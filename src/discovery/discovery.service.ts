import { LeadsService } from "../leads/leads.service";
import { publicDomain } from "./public-domain";
import { ProviderKeysService } from "./provider-keys.service";
import { ConflictException, HttpException, HttpStatus, Injectable, Logger } from "@nestjs/common";
import { DiscoveryResearchDto, DiscoverySearchDto, LocalDiscoveryDto, TavilyDiscoveryDto } from "./discovery.dto";
import { DiscoveryCandidate, OsmProvider } from "./osm.provider";
import { TavilyProvider } from "./tavily.provider";

export function sourceCoverage(candidate: DiscoveryCandidate, websiteCorroborated = false) {
  const breakdown = [
    { label: "Named category and map search area", points: 50, present: true },
    { label: "Website listed", points: 10, present: Boolean(candidate.website) },
    { label: "Address listed", points: 10, present: Boolean(candidate.address) },
    { label: "Phone listed", points: 10, present: Boolean(candidate.phone) },
    { label: "Company name corroborated on website", points: 20, present: websiteCorroborated },
  ];
  return { coverageScore: breakdown.reduce((total, item) => total + (item.present ? item.points : 0), 0), coverageBreakdown: breakdown };
}

@Injectable()
export class DiscoveryService {
  private readonly logger = new Logger(DiscoveryService.name);
  private readonly lastRun = new Map<string, number>();
  private readonly lastResearch = new Map<string, number>();
  constructor(
    private readonly osm: OsmProvider,
    private readonly tavily: TavilyProvider,
    private readonly keys: ProviderKeysService,
    private readonly leads: LeadsService,
  ) {}

  private readonly discoveryRequests = new Map<string, number[]>();

  async findCompanies(organizationId: string, input: TavilyDiscoveryDto) {
    if (input.includeMap) return this.searchLocal(organizationId, { ...input, autoReview: true });
    return this.searchWeb(organizationId, input);
  }

  private async searchWeb(organizationId: string, input: TavilyDiscoveryDto) {
    const { apiKey } = await this.keys.resolve(organizationId, "tavily");
    if (!apiKey) throw new HttpException("Configure Tavily in Settings first.", HttpStatus.SERVICE_UNAVAILABLE);
    if (!this.reserveTavilySearch(organizationId)) {
      throw new HttpException("The two-search Tavily budget has been used. Try again later.", HttpStatus.TOO_MANY_REQUESTS);
    }
    return this.tavily.findCompanies(input, apiKey);
  }

  private reserveTavilySearch(organizationId: string) {
    const now = Date.now();
    for (const [org, times] of this.discoveryRequests) {
      if (times.every(time => now - time >= 3_600_000)) this.discoveryRequests.delete(org);
    }
    const attempts = (this.discoveryRequests.get(organizationId) ?? []).filter(time => now - time < 3_600_000);
    if (attempts.length >= 2) return false;
    this.discoveryRequests.set(organizationId, [...attempts, now]);
    return true;
  }
  async search(organizationId: string, input: DiscoverySearchDto) {
    this.reserveMapSearch(organizationId);
    const candidates = await this.osm.search(input);
    return {
      provider: "OpenStreetMap / Overpass",
      candidates,
      searchedAt: new Date().toISOString(),
      note: "These are public map listings. Review each company and its website before qualification or outreach.",
    };
  }

  async searchLocal(organizationId: string, input: LocalDiscoveryDto) {
    this.reserveMapSearch(organizationId);
    const websiteBrief = /\b(no (?:existing )?website|without (?:a )?website|needs? (?:a |an )?(?:new )?website)\b/i.test(input.brief ?? "");
    const bookingBrief = /\b(?:appointments?|booking|bookings|scheduling)\b/i.test(input.brief ?? "");
    const combined = Boolean(input.researchListing || input.autoReview);
    let mapUnavailable = false;
    const listings = await this.osm.searchLocal(input, combined ? 12000 : undefined).catch(error => {
      if (!combined || !(error instanceof HttpException) || error.getStatus() !== 503) throw error;
      mapUnavailable = true;
      return [];
    });
    const candidates = listings.map(candidate => ({
      ...candidate, ...sourceCoverage(candidate),
      ...(websiteBrief && !candidate.website ? { fitSignal: "No website is listed on OpenStreetMap. Check whether the business has a site before proposing one." } : {}),
    }));
    if (websiteBrief) candidates.sort((a, b) => Number(Boolean(a.website)) - Number(Boolean(b.website)));
    const market = { city: input.city.trim(), region: input.region?.trim() || "", country: input.country.trim() };
    if (!candidates.length && combined) {
      const mapNote = mapUnavailable ? "OpenStreetMap did not respond in time." : "No map listings were found.";
      try {
        const web = await this.searchWeb(organizationId, { ...input, ...market });
        return { ...web, note: mapNote + " Tavily searched the web for candidates to review. " + web.note };
      } catch (error) {
        if (!(error instanceof HttpException)) throw error;
        return {
          provider: "OpenStreetMap / Overpass", market, candidates, searchedAt: new Date().toISOString(),
          note: mapNote + " " + error.message,
        };
      }
    }
    const outcome = input.researchListing || input.autoReview ? await this.researchMapCandidate(organizationId, input, candidates, bookingBrief) : null;
    return {
      provider: "OpenStreetMap / Overpass",
      market,
      candidates: candidates.map(candidate => candidate.providerId === outcome?.candidate?.providerId ? { ...candidate, ...outcome.candidate } : candidate),
      credits: outcome?.credits,
      searchedAt: new Date().toISOString(),
      note: "Review the listing before reaching out. Contact details are shown only when the map source publishes them." + (outcome ? " " + outcome.note : ""),
    };
  }

  private async researchMapCandidate(organizationId: string, input: LocalDiscoveryDto, candidates: DiscoveryCandidate[], bookingBrief: boolean) {
    const { apiKey } = await this.keys.resolve(organizationId, "tavily");
    if (!apiKey) return { note: "Connect Tavily to research a listing automatically." };
    const eligible = candidates.filter(candidate => candidate.website && !/^(?:www\.)?(?:facebook\.com|instagram\.com|linktr\.ee|maps\.app\.goo\.gl|google\.com)$/i.test(new URL(candidate.website).hostname));
    const ordered = eligible.sort((a, b) => Number(Boolean(b.address)) + Number(Boolean(b.phone)) - Number(Boolean(a.address)) - Number(Boolean(a.phone)));
    for (const candidate of ordered) {
      const website = candidate.website!;
      const existing = await this.leads.findExisting(organizationId, candidate.companyName, candidate.sourceUrl, publicDomain(website));
      if (existing) continue;
      if (!this.reserveTavilySearch(organizationId)) return { note: "The hourly Tavily budget is used. Map results are still available." };
      const report = await this.tavily.research({ companyName: candidate.companyName, website },
        "official business about services location contact " + (input.brief?.trim() ?? ""), apiKey).catch(() => null);
      if (!report) return { note: "Tavily research failed. The listing is available for manual review." };
      const identity = normalizeName(candidate.companyName);
      const observations = report.observations.filter(item => item.observation.length > 0);
      const confirmed = identity.length >= 5 && observations.some(item =>
        (" " + normalizeName(item.title + " " + item.observation) + " ").includes(" " + identity + " "));
      const score = confirmed ? 70 + (candidate.address ? 10 : 0) + (candidate.phone ? 10 : 0) : 50;
      const excerpts = observations.map(item => item.observation).join(" ");
      const onlineBooking = /\b(?:book online|online booking|online appointment|schedule online)\b/i.test(excerpts);
      const phoneBooking = /\b(?:call(?: us)? to (?:book|schedule|arrange)|appointments? by phone|book by phone)\b/i.test(excerpts);
      const bookingProof = observations.find(item =>
        /\b(?:book online|online booking|online appointment|schedule online|call(?: us)? to (?:book|schedule|arrange)|appointments? by phone|book by phone)\b/i.test(item.observation));
      const fitSignal = bookingBrief ? onlineBooking
        ? "The website excerpts mention online booking. Check how the current system works."
        : phoneBooking ? "Phone booking is mentioned in the website excerpts. Verify how appointments are handled."
        : "The website excerpts do not establish how customers book." : undefined;
      const result = { providerId: candidate.providerId, ...sourceCoverage(candidate, confirmed), fitSignal, needSourceUrl: bookingBrief ? bookingProof?.sourceUrl : undefined, websiteResearch: { ...report, observations } };
      if (!confirmed) return { candidate: result, credits: report.credits, note: "The website excerpts did not corroborate the business name. Review the sources before saving." };
      if (!input.autoReview) return { candidate: result, credits: report.credits, note: "Website research is ready to review." };
      if (bookingBrief) return { candidate: result, credits: report.credits,
        note: "A booking need requires manual review of the source before saving." };
      const market = [input.city.trim(), input.region?.trim() || input.city.trim(), input.country.trim()].join(", ");
      try {
        const { lead } = await this.leads.create(organizationId, {
          companyName: candidate.companyName, website, sourceUrl: candidate.sourceUrl, targetIndustry: input.industry, targetGeography: input.city, confidence: "HYPOTHESIS", excerpts: observations,
          observation: "Search target: " + candidate.category + " · " + market + ". Automated map match. Source excerpt: " + candidate.observation,
        }, { score, rationale: "Source match: 30 category + 20 map area + 20 website identity" + (candidate.address ? " + 10 listed address" : "") + (candidate.phone ? " + 10 listed phone" : "") + ". Review buying fit, contact and outreach separately." });
        return { candidate: { ...result, leadId: lead.id }, credits: report.credits, note: candidate.companyName + " was added to CRM review with its sources." };
      } catch (error) {
        if (error instanceof ConflictException) {
          return { candidate: result, credits: report.credits, note: "This company is already in your CRM." };
        }
        this.logger.warn("Could not save the researched listing to CRM review: " +
          (error instanceof Error ? error.name : "unknown error"));
        return { candidate: result, credits: report.credits,
          note: "The researched listing could not be saved automatically. The search results are available for review." };
      }
    }
    return { note: "Automatic review needs a new listing with a published business website." };
  }

  private reserveMapSearch(organizationId: string) {
    const now = Date.now();
    for (const [org, time] of this.lastRun) {
      if (now - time >= 60_000) this.lastRun.delete(org);
    }
    if (this.lastRun.has(organizationId)) {
      throw new HttpException("Wait one minute before another map search.", HttpStatus.TOO_MANY_REQUESTS);
    }
    this.lastRun.set(organizationId, now);
  }

  async researchName(organizationId: string, companyName: string, city: string) {
    const { apiKey } = await this.keys.resolve(organizationId, "tavily");
    if (!apiKey) throw new HttpException("Configure Tavily in Settings first.", HttpStatus.SERVICE_UNAVAILABLE);
    if (!this.reserveTavilySearch(organizationId)) throw new HttpException("The two-search Tavily budget has been used. Try again later.", HttpStatus.TOO_MANY_REQUESTS);
    return this.tavily.researchByName(companyName, city, apiKey);
  }

  async researchBuyerRoles(organizationId: string, input: DiscoveryResearchDto, roles: string[]) {
    const { apiKey } = await this.keys.resolve(organizationId, "tavily");
    if (!apiKey) throw new HttpException("Configure Tavily in Settings first.", HttpStatus.SERVICE_UNAVAILABLE);
    if (!this.reserveTavilySearch(organizationId)) throw new HttpException("The two-search Tavily budget has been used. Try again later.", HttpStatus.TOO_MANY_REQUESTS);
    return this.tavily.research(input, "leadership team about " + roles.join(" OR "), apiKey);
  }

  async research(
    organizationId: string,
    input: DiscoveryResearchDto,
    report = false,
    topic?: string,
  ) {
    const now = Date.now();
    if (now - (this.lastResearch.get(organizationId) ?? 0) < 10_000)
      throw new HttpException(
        "Wait ten seconds before another website research request.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    this.lastResearch.set(organizationId, now);
    const { apiKey } = await this.keys.resolve(organizationId, "tavily");
    if (!report) return this.tavily.research(input, topic, apiKey);
    return this.tavily.research(input, "official company services company background past projects case studies published results", apiKey);
  }
}

function normalizeName(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
