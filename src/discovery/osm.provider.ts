import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { publicDomain } from './public-domain';
import { DiscoverySearchDto, LocalDiscoveryDto } from './discovery.dto';

const cities = {
  karachi: { label: 'Karachi', lat: 24.8607, lon: 67.0011 },
  lahore: { label: 'Lahore', lat: 31.5204, lon: 74.3587 },
  dubai: { label: 'Dubai', lat: 25.2048, lon: 55.2708 },
  manchester: { label: 'Manchester', lat: 53.4808, lon: -2.2426 },
} as const;
const categories = {
  clinic: { key: 'amenity', value: 'clinic', label: 'clinic' },
  dentist: { key: 'amenity', value: 'dentist', label: 'dentist' },
  estate_agent: { key: 'office', value: 'estate_agent', label: 'estate agent' },
  hotel: { key: 'tourism', value: 'hotel', label: 'hotel' },
} as const;
const endpoint = 'https://overpass.private.coffee/api/interpreter';
const mirrorBase = 'https://ovp.dresel.systems';
const regionalMirrors: Record<string, string> = {
  PK: '/api-as', IN: '/api-as', AE: '/api-as', GB: '/api', US: '/api-na',
};
const countryCodes: Record<string, string> = {
  'united kingdom': 'GB', uk: 'GB', 'united states': 'US', usa: 'US',
  pakistan: 'PK', india: 'IN', 'united arab emirates': 'AE', uae: 'AE',
};
const cityBounds: Record<string, string> = {
  'PK/islamabad': '33.59,72.91,33.79,73.23',
  'PK/lahore': '31.43,74.25,31.64,74.49',
  'PK/rawalpindi': '33.51,72.96,33.66,73.17',
  'GB/glasgow': '55.79,-4.40,55.94,-4.07',
};

const localCategories: { match: RegExp; label: string; filters: string[] }[] = [
  { match: /dent(?:al|ist)/i, label: 'Dental practice', filters: ['["amenity"="dentist"]', '["healthcare"="dentist"]'] },
  { match: /hospital/i, label: 'Hospital', filters: ['["amenity"="hospital"]', '["healthcare"="hospital"]'] },
  { match: /physio/i, label: 'Physiotherapy practice', filters: ['["healthcare"="physiotherapist"]'] },
  { match: /doctor|\bgp\b|physician/i, label: 'Doctor’s practice', filters: ['["amenity"="doctors"]', '["healthcare"="doctor"]'] },
  { match: /clinic|healthcare|health care/i, label: 'Clinic', filters: ['["amenity"="clinic"]', '["healthcare"="clinic"]', '["amenity"="doctors"]', '["healthcare"="doctor"]'] },
  { match: /gym|fitness/i, label: 'Gym or fitness centre', filters: ['["leisure"="fitness_centre"]', '["amenity"="gym"]', '["leisure"="sports_centre"]["sport"~"(^|;)(fitness|bodybuilding|weightlifting)(;|$)"]'] },
  { match: /cleaning/i, label: 'Cleaning company', filters: ['["craft"="cleaning"]', '["office"="cleaning"]'] },
  {
    match: /\b(?:construction|builders?|contractors?)\b/i,
    label: 'Construction business',
    filters: ['["office"="construction_company"]', '["office"="company"]["company"="construction"]', '["craft"="builder"]'],
  },
  { match: /estate agenc|real estate|property agenc/i, label: 'Estate agency', filters: ['["office"="estate_agent"]'] },
  { match: /hotel/i, label: 'Hotel', filters: ['["tourism"="hotel"]'] },
  { match: /restaurant/i, label: 'Restaurant', filters: ['["amenity"="restaurant"]'] },
  { match: /salon/i, label: 'Salon', filters: ['["shop"="beauty"]', '["shop"="hairdresser"]'] },
  { match: /accounting/i, label: 'Accounting firm', filters: ['["office"="accountant"]'] },
  { match: /law firm/i, label: 'Law firm', filters: ['["office"="lawyer"]'] },
];
type Element = { type: string; id: number; tags?: Record<string, string>; lat?: number; lon?: number; center?: { lat: number; lon: number } };
type MapTarget = { city: string; category: string };

function isRestrictedGym(name: string, tags: Record<string, string>) {
  if (/^(?:no|private)$/i.test(tags.access ?? "") || tags.military || tags.leisure === "swimming_pool") return true;
  return /\b(?:university|nu?ml|school|military|army|swimming pool)\b/i.test(name);
}

export function buildLocalQuery(input: LocalDiscoveryDto) {
  const city = input.city.trim();
  const country = input.country.trim().toLowerCase();
  const code = (Object.prototype.hasOwnProperty.call(countryCodes, country) ? countryCodes[country] : undefined) ?? (/^[a-z]{2}$/.test(country) ? country.toUpperCase() : undefined);
  if (!code) throw new BadRequestException('For map discovery select a listed country or enter its two-letter country code.');
  if (!/^[\p{L}\p{M}\d .’'()-]+$/u.test(city)) {
    throw new BadRequestException('Enter one city or area for map discovery.');
  }
  const category = localCategories.find(({ match }) => match.test(input.industry));
  if (!category) {
    throw new BadRequestException('Map discovery supports clinics, doctors, dentists, hospitals, gyms, cleaning firms, construction businesses, estate agencies, hotels, restaurants, salons, accountants, and law firms. Other sectors can use Web search.');
  }
  const bounds = cityBounds[code + '/' + city.toLowerCase()];
  const cityPattern = city.replace(/[.()+]/g, character => '\\\\' + character);
  const area = bounds ? '' : 'area["ISO3166-1"="' + code + '"]["admin_level"="2"]->.country;'
    + 'area(area.country)["boundary"="administrative"][~"^name(:en)?$"~"^' + cityPattern + '$",i]->.city;';
  const scope = bounds ?? 'area.city';
  const filters = category.filters.map(filter => 'nwr(' + scope + ')' + filter + '["name"];').join('');
  return {
    query: '[out:json][timeout:18][maxsize:33554432];' + area + '(' + filters + ');out center 30;',
    target: { city, category: category.label },
    mirror: regionalMirrors[code] ? mirrorBase + regionalMirrors[code] + "/interpreter" : undefined,
  };
}

export type DiscoveryCandidate = {
  providerId: string;
  companyName: string;
  website: string | null;
  sourceUrl: string;
  observation: string;
  city: string;
  category: string;
  phone: string | null;
  email?: string | null;
  address: string | null;
  coordinates: { lat: number; lon: number } | null;
};

export function mapOsmElements(elements: Element[], input: DiscoverySearchDto): DiscoveryCandidate[] {
  return mapListings(elements, { city: cities[input.city].label, category: categories[input.category].label });
}

function mapListings(elements: Element[], target: MapTarget): DiscoveryCandidate[] {
  const seen = new Set<string>();
  return elements.flatMap((element) => {
    if (!['node', 'way', 'relation'].includes(element.type) || !Number.isSafeInteger(element.id)) return [];
    const tags = element.tags ?? {};
    const name = tags.name?.trim();
    if (!name || name.length < 2 || name.length > 180 || /^(gyms?|fitness cent(?:re|er)s?|(?:medical |dental |private )?clinics?|dentists?|dental practices?|doctors?|hospitals?|restaurants?)$/i.test(name)) return [];
    if (target.category === "Gym or fitness centre" && isRestrictedGym(name, tags)) return [];
    const websiteRaw = tags.website || tags["contact:website"];
    let website: string | null = null;
    if (websiteRaw) {
      try {
        const url = new URL(websiteRaw);
        publicDomain(url.href);
        if (url.href.length <= 500) website = url.href;
      } catch { /* A bad OSM website tag is not a usable website. */ }
    }
    const key = name.toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(key)) return [];
    seen.add(key);
    const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
    const address = [street, tags['addr:suburb'], tags['addr:city'], tags['addr:postcode']].filter(Boolean).join(', ').slice(0, 240) || null;
    const phone = (tags['contact:phone'] || tags.phone)?.trim().slice(0, 100) || null;
    const rawEmail = (tags['contact:email'] || tags.email)?.trim().toLowerCase() || '';
    const email = rawEmail.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(rawEmail) ? rawEmail : null;
    const lat = element.center?.lat ?? element.lat;
    const lon = element.center?.lon ?? element.lon;
    const coordinates = typeof lat === 'number' && Number.isFinite(lat) && Math.abs(lat) <= 90
      && typeof lon === 'number' && Number.isFinite(lon) && Math.abs(lon) <= 180 ? { lat, lon } : null;
    return [{
      providerId: `${element.type}/${element.id}`,
      companyName: name,
      website,
      sourceUrl: `https://www.openstreetmap.org/${element.type}/${element.id}`,
      observation: [
        'OpenStreetMap lists ' + name + ' as ' + target.category + ' in the search area for ' + target.city + '.',
        address ? 'Listed address: ' + address + '.' : '',
        phone ? 'Listed business phone: ' + phone + '.' : '',
        email ? 'Listed business email: ' + email + '.' : '',
        coordinates ? 'Map coordinates: ' + coordinates.lat + ', ' + coordinates.lon + '.' : '',
        'The listing does not verify buying intent, contact details, or current operations.',
      ].filter(Boolean).join(' '),
      ...target,
      phone,
      email,
      address,
      coordinates,
    }];
  }).slice(0, 40);
}

@Injectable()
export class OsmProvider {
  async search(input: DiscoverySearchDto, timeoutMs = 24000): Promise<DiscoveryCandidate[]> {
    const city = cities[input.city];
    const category = categories[input.category];
    const query = `[out:json][timeout:30];nwr(around:5000,${city.lat},${city.lon})["${category.key}"="${category.value}"]["name"];out center 40;`;
    const mirror = mirrorBase + (input.city === "manchester" ? "/api" : "/api-as") + "/interpreter";
    return mapOsmElements(await this.query(query, timeoutMs, mirror), input);
  }

  async searchLocal(input: LocalDiscoveryDto, timeoutMs = 24000) {
    const { query, target, mirror } = buildLocalQuery(input);
    return mapListings(await this.query(query, timeoutMs, mirror), target);
  }

  private async query(query: string, timeoutMs: number, mirror?: string): Promise<Element[]> {
    const sources = mirror ? [endpoint, mirror] : [endpoint];
    const deadline = Date.now() + timeoutMs;
    for (const source of sources) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      const requestTimeout = source === endpoint && mirror ? Math.min(remaining, Math.floor(timeoutMs * 0.6)) : remaining;
      try {
        const response = await fetch(source, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'LeadPilotAI/1.0 (https://github.com/alyhaider096/leadpilot-ai)' },
          body: new URLSearchParams({ data: query }),
          signal: AbortSignal.timeout(requestTimeout),
        });
        if (!response.ok) {
          await response.body?.cancel();
          continue;
        }
        const payload = await response.json() as { elements?: Element[]; remark?: string };
        if (!payload.remark && Array.isArray(payload.elements)) return payload.elements;
      } catch { /* A provider timeout or invalid payload may be recovered by the regional source. */ }
    }
    throw new ServiceUnavailableException('OpenStreetMap is temporarily unavailable. Try the search again later.');
  }
}
