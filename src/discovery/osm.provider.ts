import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DiscoverySearchDto } from './discovery.dto';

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
const endpoints = {
  karachi: 'https://ovp.dresel.systems/api-as/interpreter',
  lahore: 'https://ovp.dresel.systems/api-as/interpreter',
  dubai: 'https://ovp.dresel.systems/api-as/interpreter',
  manchester: 'https://ovp.dresel.systems/api/interpreter',
} as const;
type Element = { type: string; id: number; tags?: Record<string, string> };

export type DiscoveryCandidate = {
  providerId: string;
  companyName: string;
  website: string | null;
  sourceUrl: string;
  observation: string;
  city: string;
  category: string;
};

export function mapOsmElements(elements: Element[], input: DiscoverySearchDto): DiscoveryCandidate[] {
  const seen = new Set<string>();
  const city = cities[input.city];
  const category = categories[input.category];
  return elements.flatMap((element) => {
    if (!['node', 'way', 'relation'].includes(element.type) || !Number.isSafeInteger(element.id)) return [];
    const name = element.tags?.name?.trim();
    if (!name || name.length < 2 || name.length > 180) return [];
    const websiteRaw = element.tags?.website || element.tags?.['contact:website'];
    let website: string | null = null;
    if (websiteRaw) {
      try {
        const url = new URL(websiteRaw);
        if (['http:', 'https:'].includes(url.protocol)) website = url.toString();
      } catch { /* A bad OSM website tag is not a usable website. */ }
    }
    const key = `${name.toLowerCase()}|${website ?? ''}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [{
      providerId: `${element.type}/${element.id}`,
      companyName: name,
      website,
      sourceUrl: `https://www.openstreetmap.org/${element.type}/${element.id}`,
      observation: `OpenStreetMap lists ${name} as a ${category.label} near ${city.label}. This listing does not verify buying intent, contact details, or current operations.`,
      city: city.label,
      category: category.label,
    }];
  }).slice(0, 40);
}

@Injectable()
export class OsmProvider {
  async search(input: DiscoverySearchDto): Promise<DiscoveryCandidate[]> {
    const city = cities[input.city];
    const category = categories[input.category];
    const query = `[out:json][timeout:30];nwr(around:5000,${city.lat},${city.lon})["${category.key}"="${category.value}"]["name"];out center 40;`;
    try {
      const response = await fetch(endpoints[input.city], {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'LeadPilotAI/0.1 (bounded research preview)' },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(45000),
      });
      if (!response.ok) throw new Error(`Provider returned ${response.status}`);
      const payload = await response.json() as { elements?: Element[] };
      if (!Array.isArray(payload.elements)) throw new Error('Provider response missing elements');
      return mapOsmElements(payload.elements, input);
    } catch {
      throw new ServiceUnavailableException('Company source unavailable. Try a smaller search later; no leads were saved.');
    }
  }
}
