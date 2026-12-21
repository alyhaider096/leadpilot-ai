import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DiscoveryResearchDto, TavilyDiscoveryDto } from './discovery.dto';
import { publicDomain } from './public-domain';
import { discoveryCandidates } from './tavily-candidates';

type TavilyResult = { title?: string; url?: string; content?: string; score?: number };
type TavilyResponse = { results?: TavilyResult[]; usage?: { credits?: number } };

export { publicDomain };

export function mapTavilyResults(payload: TavilyResponse, domain: string) {
  const seen = new Set<string>();
  return (payload.results ?? []).flatMap((item) => {
    if (!item.url || !item.content) return [];
    let url: URL;
    try { url = new URL(item.url); } catch { return []; }
    const host = url.hostname.toLowerCase();
    if (url.username || url.password || url.protocol !== 'https:' || !(host === domain || host.endsWith(`.${domain}`)) || seen.has(url.href)) return [];
    seen.add(url.href);
    return [{ sourceUrl: url.href, title: (item.title || host).slice(0, 180), observation: item.content.replace(/\s+/g, ' ').trim().slice(0, 700), confidence: 'HYPOTHESIS' as const }];
  }).slice(0, 3);
}

@Injectable()
export class TavilyProvider {
  async findCompanies(input: TavilyDiscoveryDto, apiKey = process.env.TAVILY_API_KEY) {
    if (!apiKey) throw new ServiceUnavailableException('Add a Tavily API key in server settings.');
    const { industry, city, region, country } = input;
    try {
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: industry + ' in ' + city + ', ' + region + ', ' + country + ' official company websites',
          search_depth: 'basic', max_results: 12, include_usage: true,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error('Tavily search failed');
      const payload = await response.json() as TavilyResponse;
      if (!Array.isArray(payload.results)) throw new Error('Invalid Tavily response');
      const candidates = discoveryCandidates(payload.results, input);
      return {
        provider: 'Tavily Search',
        market: { city, region, country },
        candidates,
        credits: payload.usage?.credits ?? null,
        searchedAt: new Date().toISOString(),
        note: 'Open the source to confirm the business and location before saving. Buyer and contact details require separate evidence.',
      };
    } catch {
      throw new ServiceUnavailableException('Tavily could not finish this search. Try again shortly or add a sourced lead manually.');
    }
  }

  async research(input: DiscoveryResearchDto, topic='current services about history previous projects case studies client outcomes dates', apiKey = process.env.TAVILY_API_KEY) {
    if (!apiKey) throw new ServiceUnavailableException('Tavily research is not configured. Add TAVILY_API_KEY to the backend environment.');
    let domain: string;
    try { domain = publicDomain(input.website); } catch { throw new ServiceUnavailableException('A public company website is required for research.'); }
    try {
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: `${input.companyName.trim()} ${topic}`, search_depth: 'basic', max_results: 3, include_domains: [domain], include_raw_content: false, include_usage: true }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(`Tavily HTTP ${response.status}`);
      const payload = await response.json() as TavilyResponse;
      if (!Array.isArray(payload.results)) throw new Error('Invalid Tavily response');
      return { provider: 'Tavily Search', companyName: input.companyName, domain, observations: mapTavilyResults(payload, domain), credits: payload.usage?.credits ?? null, researchedAt: new Date().toISOString(), note: 'Website snippets are research leads. Open each source and verify claims before qualification or outreach.' };
    } catch {
      throw new ServiceUnavailableException('Website research is unavailable. No evidence was saved.');
    }
  }
}
