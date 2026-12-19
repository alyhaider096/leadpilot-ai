import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { DiscoverySearchDto } from './discovery.dto';
import { OsmProvider } from './osm.provider';

@Injectable()
export class DiscoveryService {
  private readonly lastRun = new Map<string, number>();
  constructor(private readonly osm: OsmProvider) {}

  async search(organizationId: string, input: DiscoverySearchDto) {
    const now = Date.now();
    const last = this.lastRun.get(organizationId) ?? 0;
    if (now - last < 60_000) throw new HttpException('Wait one minute before another discovery search.', HttpStatus.TOO_MANY_REQUESTS);
    this.lastRun.set(organizationId, now);
    const candidates = await this.osm.search(input);
    return { provider: 'OpenStreetMap / Overpass', candidates, searchedAt: new Date().toISOString(), note: 'These are public map listings. Review each company and its website before qualification or outreach.' };
  }
}
