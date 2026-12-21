import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { PrismaService } from '../database/prisma.service';

@Controller('api/overview')
@UseGuards(AuthGuard)
export class OverviewController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async get(@Req() request: AuthRequest) {
    const organizationId = request.auth.organizationId;
    const [groups, recent, flowGroups, replies, meetings, sourcedLeads] = await Promise.all([
      this.prisma.lead.groupBy({ by: ['status'], where: { organizationId }, _count: { _all: true } }),
      this.prisma.lead.findMany({ where: { organizationId }, select: { id: true, companyName: true, status: true, discoveredAt: true, sourceUrl: true }, orderBy: { discoveredAt: 'desc' }, take: 5 }),
      this.prisma.leadFlow.groupBy({ by: ['state'], where: { lead: { organizationId } }, _count: { _all: true } }),
      this.prisma.leadFlow.count({ where: { lead: { organizationId }, state: 'ACCEPTED', reply: { not: null } } }),
      this.prisma.leadFlow.count({ where: { lead: { organizationId }, state: 'ACCEPTED', meetingAt: { not: null } } }),
      this.prisma.lead.findMany({
        where: { organizationId, evidence: { some: { observation: { startsWith: 'Search target: ' } } } },
        select: { evidence: { where: { observation: { startsWith: 'Search target: ' } }, orderBy: { checkedAt: 'asc' }, take: 1, select: { observation: true } } },
      }),
    ]);
    const counts = { total: 0, discovered: 0, qualified: 0, approved: 0, rejected: 0, contacted: 0 };
    for (const group of groups) {
      counts.total += group._count._all;
      const key = group.status.toLowerCase() as keyof typeof counts;
      counts[key] = group._count._all;
    }
    const countries = new Map<string, number>();
    for (const lead of sourcedLeads) {
      const observation = lead.evidence[0]?.observation;
      const market = observation?.split(/\. (?:Reviewer confirmed company and location|Automated map match)\. Source excerpt: /)[0].split(' · ').at(-1);
      const parts = market?.split(', ') ?? [];
      const country = parts.length >= 3 ? parts.at(-1)?.trim() : undefined;
      if (!country) continue;
      countries.set(country, (countries.get(country) ?? 0) + 1);
    }
    const flowCount = (state: string) => flowGroups.find(group => group.state === state)?._count._all ?? 0;
    return {
      counts,
      recent,
      analytics: {
        countries: Array.from(countries, ([name, count]) => ({ name, count })),
        drafts: flowCount('DRAFT'),
        accepted: flowCount('ACCEPTED'),
        replies,
        meetings,
      },
    };
  }
}
