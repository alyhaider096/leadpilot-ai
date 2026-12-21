import { publicDomain } from './public-domain';
import type { TavilyDiscoveryDto } from './discovery.dto';

export type SearchResult = { title?: string; url?: string; content?: string };

const directoryDomains = [
  'facebook.com', 'linkedin.com', 'instagram.com', 'yelp.com',
  'google.com', 'reddit.com', 'tripadvisor.com', 'wikipedia.org',
  'dentagama.com', 'drcompare.co.uk', 'fyple.co.uk', 'tracxn.com',
  'dentistsaround.co.uk', 'bizpages.org',
];
const directoryTitle = /^(?:the\s+)?(?:top|best|find|list of|directory)\b|\b(?:companies near you|directory listings|reviews and ratings)\b/i;
const fold = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const contains = (text: string, token: string) => token.length > 0 && (' ' + text + ' ').includes(' ' + token + ' ');

export function discoveryCandidates(results: SearchResult[], input: TavilyDiscoveryDto) {
  const city = fold(input.city);
  const region = fold(input.region);
  const country = fold(input.country);
  const byDomain = new Map<string, {providerId:string;companyName:string;website:string;sourceUrl:string;observation:string;city:string;category:string;locationStatus:string}>();
  results.forEach(result => {
    if (typeof result.url !== 'string' || result.url.length > 500 ||
        typeof result.title !== 'string' || typeof result.content !== 'string') return;
    let url: URL, domain: string;
    try { url = new URL(result.url); domain = publicDomain(result.url); } catch { return; }
    if (url.protocol !== 'https:' || directoryDomains.some(d => domain === d || domain.endsWith('.' + d)) ||
        directoryTitle.test(result.title.trim())) return;

    if (/^\/(?:search|directory|listing|category|companies)\b/i.test(url.pathname) ||
        /^(?:dentists|dental clinics|dental practices) (?:in|near)\b/i.test(result.title.trim())) return;
    const raw = result.content.replace(/\s+/g, ' ').trim();
    const text = fold(result.title + ' ' + raw);
    const hasCity = contains(text, city);
    const british = country === 'united kingdom' || country === 'uk';
    const us = country === 'united states' || country === 'usa';
    const hasRegion = contains(text, region);
    const hasUsManchester = city === 'manchester' && (contains(text, 'new hampshire') || /\bManchester,?\s+NH\b/i.test(result.title + ' ' + raw));
    const countrySignal = contains(text, country) ||
      (british && (contains(text, 'uk') || domain.endsWith('.uk'))) ||
      (us && (contains(text, 'usa') || contains(text, 'united states')));
    if (british && hasUsManchester && !hasRegion && !countrySignal) return;
    if (raw.length < 10) return;
    const title = result.title.split(/\s+[|–—-]\s+/).map(s => s.trim()).filter(Boolean);
    const companyName = (title.find(part => fold(part).replace(/ /g, '').includes(domain.split('.')[0].replaceAll('-', ''))) ??
      title[0] ?? domain).replace(/\s+/g, ' ').slice(0, 120);
    const locationStatus = hasCity && (hasRegion || countrySignal) ? 'supported' : 'review';
    // The snippet may mention several places. Location still needs human review.
    const cityOffset = raw.toLowerCase().indexOf(input.city.trim().toLowerCase());
    const observation = raw.slice(Math.max(0, cityOffset - 100), Math.max(0, cityOffset - 100) + 650).trim();
    if (byDomain.get(domain)?.locationStatus === 'supported' || (byDomain.has(domain) && locationStatus === 'review')) return;
    byDomain.set(domain, {
      providerId: domain,
      companyName,
      website: url.origin,
      sourceUrl: url.href,
      observation,
      city: input.city,
      category: input.industry,
      locationStatus,
    });
  });
  return [...byDomain.values()].sort((a, b) => Number(b.locationStatus === 'supported') - Number(a.locationStatus === 'supported'));
}
