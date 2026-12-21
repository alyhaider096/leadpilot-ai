import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';

export const providerNames = ['tavily', 'openai', 'apollo'] as const;
export type ProviderName = (typeof providerNames)[number];

@Injectable()
export class ProviderKeysService {
  constructor(private readonly prisma: PrismaService) {}

  private key(organizationId: string) {
    const master = process.env.PROVIDER_ENCRYPTION_KEY || process.env.MAILBOX_ENCRYPTION_KEY || '';
    if (!/^[a-f0-9]{64}$/i.test(master)) throw new ServiceUnavailableException('Workspace key storage is unavailable.');
    return Buffer.from(hkdfSync('sha256', Buffer.from(master, 'hex'), organizationId, 'leadpilot-provider-keys-v1', 32));
  }

  private server(organizationId: string, provider: ProviderName) {
    switch (provider) {
      case 'tavily': return { apiKey: process.env.TAVILY_API_KEY, model: null };
      case 'openai': return { apiKey: process.env.OPENAI_API_KEY, model: process.env.OPENAI_MODEL || null };
      case 'apollo': return { apiKey: process.env.APOLLO_ORGANIZATION_ID === organizationId ? process.env.APOLLO_API_KEY : undefined, model: null };
    }
  }

  async status(organizationId: string) {
    const rows = await this.prisma.providerKey.findMany({ where: { organizationId }, select: { provider: true, model: true } });
    const providers = providerNames.map(provider => {
      const saved = rows.find(row => row.provider === provider);
      const defaults = this.server(organizationId, provider);
      const available = !!defaults.apiKey && (provider !== 'openai' || !!defaults.model);
      return { provider, source: saved ? 'workspace' : available ? 'server' : null, model: saved ? saved.model : available ? defaults.model : null };
    });
    return {
      providers,
      tavilyConfigured: providers.some(item => item.provider === 'tavily' && item.source),
      openaiConfigured: providers.some(item => item.provider === 'openai' && item.source),
    };
  }

  async save(organizationId: string, provider: ProviderName, apiKey: string, model?: string) {
    if (provider === 'openai' && !model) throw new BadRequestException('Enter an OpenAI model ID.');
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key(organizationId), iv);
    cipher.setAAD(Buffer.from(provider));
    const sealed = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final()]);
    const ciphertext = [iv, cipher.getAuthTag(), sealed].map(value => value.toString('base64url')).join('.');
    const data = { ciphertext, model: provider === 'openai' ? model! : null };
    await this.prisma.providerKey.upsert({
      where: { organizationId_provider: { organizationId, provider } },
      create: { organizationId, provider, ...data },
      update: data,
    });
    return this.status(organizationId);
  }

  async remove(organizationId: string, provider: ProviderName) {
    await this.prisma.providerKey.deleteMany({ where: { organizationId, provider } });
    return this.status(organizationId);
  }

  async resolve(organizationId: string, provider: ProviderName, workspaceOnly = false) {
    const row = await this.prisma.providerKey.findUnique({ where: { organizationId_provider: { organizationId, provider } } });
    if (!row) return workspaceOnly ? { apiKey: undefined, model: null } : this.server(organizationId, provider);
    try {
      const [iv, tag, sealed] = row.ciphertext.split('.').map(value => Buffer.from(value, 'base64url'));
      const decipher = createDecipheriv('aes-256-gcm', this.key(organizationId), iv);
      decipher.setAAD(Buffer.from(provider));
      decipher.setAuthTag(tag);
      return { apiKey: Buffer.concat([decipher.update(sealed), decipher.final()]).toString('utf8'), model: row.model };
    } catch {
      throw new ServiceUnavailableException('The saved provider key could not be opened. Replace it in Settings.');
    }
  }
}
