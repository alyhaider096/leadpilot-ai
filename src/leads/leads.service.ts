import { z } from "zod";
import { mapTavilyResults, MAX_TAVILY_EXCERPT_LENGTH, MAX_TAVILY_SOURCE_URL_LENGTH, publicDomain } from "../discovery/tavily.provider";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { LeadStatus, Prisma } from "@prisma/client";
import { PrismaService } from "../database/prisma.service";
import { CreateLeadDto, UpdateLeadDto } from "./leads.dto";

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(organizationId: string, status?: string) {
    if (status && !Object.values(LeadStatus).includes(status as LeadStatus)) {
      throw new BadRequestException("Unknown lead status.");
    }
    const leads = await this.prisma.lead.findMany({
      where: {
        organizationId,
        ...(status ? { status: status as LeadStatus } : {}),
      },
      include: { evidence: true, flow: true },
      orderBy: { discoveredAt: "desc" },
    });
    return { leads };
  }

  async get(organizationId: string, id: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, organizationId },
      include: { evidence: true, flow: true },
    });
    if (!lead) throw new NotFoundException("Lead not found.");
    return { lead };
  }

  async findExisting(organizationId: string, companyName: string, sourceUrl: string, domain?: string | null) {
    return this.prisma.lead.findFirst({
      where: { organizationId, OR: [
        ...(sourceUrl.startsWith("https://www.openstreetmap.org/") ? [{ sourceUrl }] : []),
        { companyName: { equals: companyName, mode: "insensitive" } },
        ...(domain ? [{ domain }] : []),
      ] },
      select: { id: true },
    });
  }

  async create(organizationId: string, input: CreateLeadDto, sourceMatch?: { score: number; rationale: string }) {
    const targetIndustry = input.targetIndustry?.trim();
    const targetGeography = input.targetGeography?.trim();
    const companyName = input.companyName.trim();
    const observation = input.observation.trim();
    if (companyName.length < 2 || observation.length < 10) {
      throw new BadRequestException(
        "Add a company name and a specific observation of at least 10 characters.",
      );
    }
    const websiteDomain = input.website
      ? new URL(input.website).hostname.toLowerCase().replace(/^www\./, "")
      : null;
    const domain =
      (input.domain
        ?.trim()
        .toLowerCase()
        .replace(/^www\./, "") ||
        websiteDomain) ??
      null;
    if (websiteDomain && domain && websiteDomain !== domain) {
      throw new BadRequestException("Website and domain do not match.");
    }
    const excerpts = z
      .array(
        z.object({
          sourceUrl: z.string().max(MAX_TAVILY_SOURCE_URL_LENGTH),
          observation: z.string().trim().min(1).max(MAX_TAVILY_EXCERPT_LENGTH),
        }),
      )
      .max(3)
      .safeParse(input.excerpts ?? []);
    if (!excerpts.success)
      throw new BadRequestException("Invalid research excerpts.");
    const extra =
      excerpts.data.length && input.website
        ? mapTavilyResults(
            {
              results: excerpts.data.map((e) => ({
                url: e.sourceUrl,
                content: e.observation,
              })),
            },
            publicDomain(input.website),
          ).map((e) => ({
            url: e.sourceUrl,
            observation: e.observation,
            confidence: e.confidence,
          }))
        : [];
    if (extra.length !== excerpts.data.length)
      throw new BadRequestException("Check the company website and sources.");
    const duplicate = await this.findExisting(organizationId, companyName, input.sourceUrl, domain);
    if (duplicate)
      throw new ConflictException("This company is already in your workspace.");
    try {
      const lead = await this.prisma.lead.create({
        data: {
          organizationId,
          companyName,
          ...(targetIndustry && targetGeography ? { targetIndustry, targetGeography, reviewState: "PENDING" } : {}),
          website: input.website || null,
          domain,
          sourceUrl: input.sourceUrl,
          ...(sourceMatch ? { fitScore: sourceMatch.score, rationale: sourceMatch.rationale } : {}),
          evidence: {
            create: [
              {
                url: input.sourceUrl,
                observation,
                confidence: input.confidence,
              },
              ...extra,
            ],
          },
        },
        include: { evidence: true, flow: true },
      });
      return { lead };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "This company is already in your workspace.",
        );
      }
      throw error;
    }
  }

  async update(organizationId: string, id: string, input: UpdateLeadDto) {
    if (!["APPROVED", "REJECTED", "DISCOVERED"].includes(input.status)) {
      throw new BadRequestException(
        "Manual review can approve, reject, or return a lead to discovery.",
      );
    }
    const { lead: current } = await this.get(organizationId, id);
    if (
      current.status === "CONTACTED" ||
      (current.flow && current.flow.state !== "DRAFT")
    )
      throw new ConflictException("Outreach is already in progress.");
    const lead = await this.prisma.lead.update({
      where: {
        id,
        organizationId,
        updatedAt: current.updatedAt,
        OR: [{ flow: null }, { flow: { state: "DRAFT" } }],
      },
      data: { status: input.status },
      include: { evidence: true, flow: true },
    });
    return { lead };
  }
}
