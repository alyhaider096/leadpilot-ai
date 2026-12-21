import { ProviderKeysService } from './provider-keys.service';
import { createHash } from 'node:crypto';
import { BadRequestException, Controller, Get, HttpException, NotFoundException, Param, Post, Req, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { PrismaService } from '../database/prisma.service';

type Person = { id?: string; first_name?: string; last_name_obfuscated?: string; title?: string; organization?: { name?: string; primary_domain?: string }; has_email?: boolean };
type Match = { name: string; title: string; company: string; emailAvailable: boolean };
const DAY = 86400000;

@Controller('api/apollo')
@UseGuards(AuthGuard)
export class ApolloController {
  private readonly recent = new Map<string, { expires: number; matches: Match[] }>();
  private readonly running = new Set<string>();
  private readonly recentRequests = new Map<string, number>();

  constructor(private readonly prisma: PrismaService, private readonly keys: ProviderKeysService) {}

  @Get('status')
  async status(@Req() request: AuthRequest) {
    const { providers } = await this.keys.status(request.auth.organizationId);
    return { configured: providers.some(provider => provider.provider === 'apollo' && provider.source) };
  }

  @Post('leads/:id')
  async search(@Req() request: AuthRequest, @Param('id') id: string) {
    const organizationId = request.auth.organizationId;
    const { apiKey } = await this.keys.resolve(organizationId, 'apollo');
    if (!apiKey) throw new ServiceUnavailableException('Apollo is unavailable in this workspace.');
    const lead = await this.prisma.lead.findFirst({ where: { id, organizationId }, select: { domain: true, status: true } });
    if (!lead) throw new NotFoundException('Company not found.');
    if (!lead.domain || !['QUALIFIED', 'APPROVED', 'CONTACTED'].includes(lead.status)) {
      throw new BadRequestException('Qualify or approve a company with a website first.');
    }
    const profile = await this.prisma.businessProfile.findUnique({ where: { organizationId }, select: { decisionMakerTitles: true, employeeMin: true, employeeMax: true } });
    const titles = [...new Set(profile?.decisionMakerTitles.map(title => title.trim()).filter(Boolean) ?? [])].slice(0, 4);
    if (!titles.length) throw new BadRequestException('Add target buyer roles in Settings first.');
    const size = profile?.employeeMin != null && profile.employeeMax != null
      ? profile.employeeMin + ',' + profile.employeeMax
      : null;
    const cacheKey = JSON.stringify([organizationId, createHash('sha256').update(apiKey).digest('hex'), lead.domain, size, ...titles]);
    const cached = this.recent.get(cacheKey);
    if (cached && cached.expires > Date.now()) return { matches: cached.matches, cached: true };
    if (this.running.has(organizationId) || Date.now() - (this.recentRequests.get(organizationId) ?? 0) < 15000) throw new HttpException('Wait 15 seconds before another lookup.', 429);

    this.running.add(organizationId);
    this.recentRequests.set(organizationId, Date.now());
    try {
      const url = new URL('https://api.apollo.io/api/v1/mixed_people/api_search');
      url.searchParams.append('q_organization_domains_list[]', lead.domain);
      for (const title of titles) url.searchParams.append('person_titles[]', title);
      if (size) url.searchParams.append('organization_num_employees_ranges[]', size);
      url.searchParams.set('page', '1');
      url.searchParams.set('per_page', '5');
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'x-api-key': apiKey, Accept: 'application/json' },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new ServiceUnavailableException('Apollo search unavailable (' + response.status + '). Check the key and People Search permission.');
      const payload = (await response.json()) as { people?: Person[] };
      if (!Array.isArray(payload.people)) throw new Error('Invalid Apollo response.');
      const matches = payload.people.slice(0, 5).filter(person => {
        const knownDomain = person.organization?.primary_domain?.toLowerCase().replace(/^www\./, '');
        return person.first_name && person.title && (!knownDomain || knownDomain === lead.domain);
      }).map(person => ({
        name: [person.first_name, person.last_name_obfuscated].filter(Boolean).join(' '),
        title: person.title!,
        company: person.organization?.name ?? '',
        emailAvailable: person.has_email === true,
      }));
      for (const [key, entry] of this.recent) if (entry.expires <= Date.now()) this.recent.delete(key);
      if (this.recent.size >= 200) {
        const oldest = this.recent.keys().next().value;
        if (oldest) this.recent.delete(oldest);
      }
      this.recent.set(cacheKey, { expires: Date.now() + DAY, matches });
      return { matches, cached: false };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException('Apollo did not return a usable result. No enrichment was requested.');
    } finally {
      this.running.delete(organizationId);
    }
  }
}
