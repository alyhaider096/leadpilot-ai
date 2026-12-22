import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DiscoveryResearchDto, TavilyDiscoveryDto } from './discovery.dto';
import { publicDomain } from './public-domain';
import { discoveryCandidates, isHealthcareBuyer } from './tavily-candidates';

type TavilyResult = { title?: string; url?: string; content?: string; score?: number };
type TavilyResponse = { results?: TavilyResult[]; usage?: { credits?: number } };

export { publicDomain };

export const MAX_TAVILY_EXCERPT_LENGTH = 2600;
export const MAX_TAVILY_SOURCE_URL_LENGTH = 2048;

export function mapTavilyResults(payload: TavilyResponse, domain: string) {
  const seen = new Set<string>();
  return (payload.results ?? []).flatMap((item) => {
    if (typeof item.url !== 'string' || typeof item.content !== 'string') return [];
    const observation = item.content.replace(/\s+/g, ' ').trim().slice(0, MAX_TAVILY_EXCERPT_LENGTH);
    if (!observation) return [];
    let url: URL;
    try { url = new URL(item.url); } catch { return []; }
    const host = url.hostname.toLowerCase();
    if (url.href.length > MAX_TAVILY_SOURCE_URL_LENGTH || url.username || url.password || url.protocol !== 'https:' || !(host === domain || host.endsWith(`.${domain}`)) || seen.has(url.href)) return [];
    seen.add(url.href);
    return [{ sourceUrl: url.href, title: (item.title || host).slice(0, 180), observation, confidence: 'HYPOTHESIS' as const }];
  }).slice(0, 3);
}

export function mapNameResearchResults(payload: TavilyResponse, companyName: string, city: string) {
  const normalize = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const company = normalize(companyName), location = normalize(city);
  if (company.length < 4 || location.length < 2) return [];
  const seen = new Set<string>();
  return (payload.results ?? []).flatMap(item => {
    if (typeof item.url !== 'string' || typeof item.content !== 'string') return [];
    try {
      const url = new URL(item.url);
      publicDomain(item.url);
      if (url.protocol !== 'https:' || seen.has(url.href)) return [];
      const identity = ' ' + normalize((item.title || '') + ' ' + url.pathname + ' ' + url.hostname) + ' ';
      if (!identity.includes(' ' + company + ' ') ||
          /\b(?:parking|nearby|directions)\b/i.test(item.title || '')) return [];
      const text = normalize((item.title || '') + ' ' + item.content);
      if (!(' ' + text + ' ').includes(' ' + location + ' ')) return [];
      seen.add(url.href);
      return [{ sourceUrl: url.href, title: (item.title || url.hostname).slice(0, 180),
        observation: item.content.replace(/\s+/g, ' ').trim().slice(0, MAX_TAVILY_EXCERPT_LENGTH), confidence: 'HYPOTHESIS' as const }];
    } catch { return []; }
  }).slice(0, 3);
}

export function extractPossibleContacts(observations: { sourceUrl: string; observation: string }[], companyDomain?: string) {
  const emails = new Map<string, string>();
  const phones = new Map<string, string>();
  for (const item of observations) {
    if (companyDomain && !isCompanyHost(item.sourceUrl, companyDomain)) continue;
    const listing = item.observation.split(/\b(?:parking near|nearby (?:parking|businesses|places)|related listings|similar businesses|other businesses|other locations|recommended places)\b/i)[0];
    for (const match of listing.matchAll(/[A-Z0-9._%+-]+\s*@\s*[A-Z0-9-]+(?:\.[A-Z0-9-]+)+/gi)) {
      const email = match[0].replace(/\s/g, "").toLowerCase();
      const label = listing.slice(Math.max(0, (match.index ?? 0) - 40), match.index);
      if (email.length <= 254 && (companyDomain ? isCompanyHost("https://" + email.split("@")[1], companyDomain)
        : /\b(?:e-?mail|contact)\s*[:|]?\s*$/i.test(label))) {
        if (!emails.has(email)) emails.set(email, item.sourceUrl);
      }
    }
    for (const match of listing.matchAll(/\+?\d[\d ().-]{6,}\d/g)) {
      const value = match[0].trim(), digits = value.replace(/\D/g, '');
      const label = listing.slice(Math.max(0, (match.index ?? 0) - 40), match.index);
      if (digits.length >= 8 && digits.length <= 15 && /\b(?:phone|telephone|tel|call|mobile)\s*[:.]?\s*$/i.test(label) &&
          !/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/.test(value) && !phones.has(value)) phones.set(value, item.sourceUrl);
    }
  }
  return {
    contacts: Array.from(emails, ([email, sourceUrl]) => ({ email, sourceUrl })).slice(0, 5),
    phones: Array.from(phones, ([phone, sourceUrl]) => ({ phone, sourceUrl })).slice(0, 5),
  };
}

function isCompanyHost(url: string, domain: string) {
  try {
    const host = publicDomain(url);
    return host === domain || host.endsWith("." + domain);
  } catch { return false; }
}

@Injectable()
export class TavilyProvider {
  async researchByName(companyName: string, city: string, apiKey?: string) {
    if (!apiKey) throw new ServiceUnavailableException('Add a Tavily API key in Settings.');
    try {
      const query = [companyName, city, 'business contact email phone website'].map(part => part.replace(/[\r\n"]/g, ' ').trim()).join(' ');
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST', headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, search_depth: 'advanced', chunks_per_source: 3, max_results: 8, include_usage: true, auto_parameters: false }),
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) throw new Error('Tavily request failed');
      const payload = await response.json() as TavilyResponse;
      if (!Array.isArray(payload.results)) throw new Error('Invalid response');
      return { observations: mapNameResearchResults(payload, companyName, city), credits: payload.usage?.credits ?? null };
    } catch {
      throw new ServiceUnavailableException('Name research is unavailable. No evidence was saved.');
    }
  }
  async findCompanies(input: TavilyDiscoveryDto, apiKey = process.env.TAVILY_API_KEY) {
    if (!apiKey) throw new ServiceUnavailableException('Add a Tavily API key in server settings.');
    const { industry, city, region = '', country } = input;
    const healthcare = isHealthcareBuyer(industry);
    const place = [city, region, country].filter(Boolean).join(', ');
    const buyerType = /^(healthcare|health care)$/i.test(industry.trim()) ? 'independent private GP practices and medical clinics' : industry;
    const brief = input.brief?.trim().replace(/\s+/g, ' ').split(/\b(?:we offer|we provide|we sell|we build|our service|our offer)\b/i)[0].trim();
    // Provider-side search starts with the buyer, even when the brief describes our offer.
    const specialties = ["implants", "physiotherapy", "dermatology", "paediatrics", "pediatrics", "cosmetic dentistry", "private GP"].filter(term => brief?.toLowerCase().includes(term.toLowerCase())).slice(0, 2);
    const query = healthcare
      ? buyerType + ' in ' + place + ' treating patients appointment contact address official practice website' + (specialties.length ? ' ' + specialties.join(' ') : '')
      : industry + ' in ' + place + ' official company websites' + (brief ? '. Prospect criteria: ' + brief : '');
    try {
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          search_depth: 'advanced', chunks_per_source: 3, max_results: 12, include_usage: true, auto_parameters: false,
        }),
        signal: AbortSignal.timeout(20000),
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
        note: healthcare ? 'Patient-facing providers only. Review the cited location and appointment process. A missing booking link in the excerpt does not establish a gap.' : 'Open the source to confirm the business and location before saving. Buyer and contact details require separate evidence.',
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
        body: JSON.stringify({ query: `${input.companyName.trim()} ${topic}`, search_depth: 'advanced', chunks_per_source: 3, max_results: 3, include_domains: [domain], include_raw_content: false, include_usage: true, auto_parameters: false }),
        signal: AbortSignal.timeout(20000),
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
