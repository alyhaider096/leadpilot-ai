import { ProviderKeysService } from "./provider-keys.service";
import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { DiscoveryResearchDto, DiscoverySearchDto, TavilyDiscoveryDto } from "./discovery.dto";
import { OsmProvider } from "./osm.provider";
import { TavilyProvider } from "./tavily.provider";

@Injectable()
export class DiscoveryService {
  private readonly lastRun = new Map<string, number>();
  private readonly lastResearch = new Map<string, number>();
  constructor(
    private readonly osm: OsmProvider,
    private readonly tavily: TavilyProvider,
    private readonly keys: ProviderKeysService,
  ) {}

  private readonly lastTavilyRun = new Map<string, number>();

  async findCompanies(organizationId: string, input: TavilyDiscoveryDto) {
    const now = Date.now();
    if (now - (this.lastTavilyRun.get(organizationId) ?? 0) < 15000) {
      throw new HttpException("Wait 15 seconds before another web search.", HttpStatus.TOO_MANY_REQUESTS);
    }
    this.lastTavilyRun.set(organizationId, now);
    const { apiKey } = await this.keys.resolve(organizationId, "tavily");
    return this.tavily.findCompanies(input, apiKey);
  }

  async search(organizationId: string, input: DiscoverySearchDto) {
    const now = Date.now();
    const last = this.lastRun.get(organizationId) ?? 0;
    if (now - last < 60_000)
      throw new HttpException(
        "Wait one minute before another discovery search.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    this.lastRun.set(organizationId, now);
    const candidates = await this.osm.search(input);
    return {
      provider: "OpenStreetMap / Overpass",
      candidates,
      searchedAt: new Date().toISOString(),
      note: "These are public map listings. Review each company and its website before qualification or outreach.",
    };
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
    const topics = [
      "services",
      "about history",
      "services case studies results",
    ];
    const reports = await Promise.all(
      topics.map((topic) => this.tavily.research(input, topic, apiKey)),
    );
    const seen = new Set<string>();
    const observations = reports.flatMap((result, index) =>
      result.observations.flatMap((item) => {
        const key = item.sourceUrl + "|" + item.observation;
        if (seen.has(key) || !item.observation) return [];
        seen.add(key);
        return [
          {
            ...item,
            observation:
              "[" +
              topics[index] +
              "] " +
              item.title +
              " - " +
              item.observation,
          },
        ];
      }),
    );
    return {
      ...reports[0],
      observations,
      credits: reports.some((r) => r.credits === null)
        ? null
        : reports.reduce((sum, r) => sum + (r.credits ?? 0), 0),
    };
  }
}
