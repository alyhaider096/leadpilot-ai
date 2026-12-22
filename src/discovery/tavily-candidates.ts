import { publicDomain } from './public-domain';
import type { TavilyDiscoveryDto } from './discovery.dto';

export type SearchResult = { title?: string; url?: string; content?: string };

const directoryDomains = [
  'facebook.com', 'linkedin.com', 'instagram.com', 'yelp.com',
  'google.com', 'reddit.com', 'tripadvisor.com', 'wikipedia.org',
  'dentagama.com', 'drcompare.co.uk', 'fyple.co.uk', 'tracxn.com',
  'dentistsaround.co.uk', 'bizpages.org', 'oladoc.com', 'marham.pk', 'practo.com', 'healthgrades.com', 'whatclinic.com', 'zocdoc.com',
];
const directoryContent = /\b(?:compare (?:doctors|dentists|clinics|providers)|find (?:a |the right )?(?:doctor|dentist|clinic) near you|browse\s+(?:dentists|clinics|providers)|doctors? (?:directory|listings))\b/i;
const directoryTitle = /^(?:the\s+)?(?:top|best|find|list of|directory)\b|\b(?:companies near you|directory listings|reviews and ratings)\b/i;
const fold = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const contains = (text: string, token: string) => token.length > 0 && (' ' + text + ' ').includes(' ' + token + ' ');

export function isHealthcareBuyer(industry: string) {
  return /\b(healthcare|health care|hospital[s]?|clinic[s]?|dental|dentist[s]?|doctor[s]?|gp|medical practice[s]?|physiotherapy|surgeon[s]?)\b/i.test(industry)
    && !/\b(agenc(?:y|ies)|marketing|software|consulting|design|recruitment)\b/i.test(industry);
}

const agencyPage = /\b(marketing agenc(?:y|ies)|digital agenc(?:y|ies)|web(?:site)? design|healthcare seo|dental seo|lead generation|marketing for (?:doctors|clinics|dentists)|software for clinics|book a demo|we help (?:private )?clinics)\b/i;
const medicalProvider = /\b(patient[s]?|dentistry|dental|treatments?|private gp|general practice|medical clinic|hospital|physiotherapy|doctor[s]?|surgeon[s]?|consultations?|diagnostic[s]?)\b/i;

export function discoveryCandidates(results: SearchResult[], input: TavilyDiscoveryDto) {
  const healthcare = isHealthcareBuyer(input.industry);
  const city = fold(input.city);
  const region = fold(input.region ?? "");
  const country = fold(input.country);
  const byDomain = new Map<string, {providerId:string;companyName:string;website:string;sourceUrl:string;observation:string;city:string;category:string;locationStatus:string; fitSignal?:string; score:number}>();
  results.forEach(result => {
    if (typeof result.url !== 'string' || result.url.length > 500 ||
        typeof result.title !== 'string' || typeof result.content !== 'string') return;
    let url: URL, domain: string;
    try { url = new URL(result.url); domain = publicDomain(result.url); } catch { return; }
    if (url.protocol !== 'https:' || directoryDomains.some(d => domain === d || domain.endsWith('.' + d)) ||
        directoryTitle.test(result.title.trim())) return;

    if (/^\/(?:search|directory|listing|category|companies)\b/i.test(url.pathname) ||
        (healthcare && /[:|–—-]\s*(?:reviews?\s+(?:and|&)\s+contact|ratings?\s+(?:and|&)\s+reviews?)\b/i.test(result.title)) ||
        /^(?:dentists|dental clinics|dental practices) (?:in|near)\b/i.test(result.title.trim())) return;
    const raw = result.content.replace(/\s+/g, ' ').trim();
    if (directoryContent.test(result.title + ' ' + raw)) return;
    if (healthcare && (/\/(?:blog|news|articles|resources)\//i.test(url.pathname) ||
        agencyPage.test(result.title + ' ' + raw + ' ' + url.pathname.replace(/-/g, ' ')) ||
        !medicalProvider.test(result.title + ' ' + raw))) return;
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
    if (raw.length < 10 || (healthcare && !hasCity)) return;
    const title = result.title.split(/\s+[|–—-]\s+/).map(s => s.trim()).filter(Boolean);
    const companyName = (title.find(part => fold(part).replace(/ /g, '').includes(domain.split('.')[0].replaceAll('-', ''))) ??
      title[0] ?? domain).replace(/\s+/g, ' ').slice(0, 120);
    const locationStatus = hasCity && (hasRegion || countrySignal) ? 'supported' : 'review';
    // The snippet may mention several places. Location still needs human review.
    const cityOffset = raw.toLowerCase().indexOf(input.city.trim().toLowerCase());
    const observation = raw.slice(Math.max(0, cityOffset - 100), Math.max(0, cityOffset - 100) + 650).trim();
    const online = /\b(?:book on[- ]line|online booking|online appointments?|online scheduling)\b/i.test(raw);
    const bookingLink = /\b(?:book now|book an appointment|booking button|book appointment)\b/i.test(raw);
    const contact = /\b(?:call (?:us|to book|to arrange|for an appointment)|phone (?:us|to book)|by phone|telephone to book|appointments? by phone)\b/i.test(raw);
    const fitSignal = healthcare ? online ? 'Online booking mentioned. Check for workflow gaps.'
      : contact ? 'Phone contact or booking mentioned. Ask how appointments are handled.'
      : bookingLink ? 'Appointment booking mentioned. Check how it handles intake.'
      : 'Booking process unverified. Check the source before outreach.' : undefined;
    const score = (locationStatus === 'supported' ? 4 : 0) + (healthcare && contact && !online && !bookingLink ? 2 : 0)
      + (healthcare && /\b(private|independent)\b/i.test(raw) ? 1 : 0);
    if ((byDomain.get(domain)?.score ?? -1) >= score) return;
    byDomain.set(domain, {
      providerId: domain,
      companyName,
      website: url.origin,
      sourceUrl: url.href,
      observation,
      city: input.city,
      category: input.industry,
      locationStatus, fitSignal, score,
    });
  });
  return [...byDomain.values()].sort((a, b) => b.score - a.score).map(({score: _score, ...candidate}) => candidate);
}
