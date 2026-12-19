import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { google } from 'googleapis';
import { PrismaService } from '../database/prisma.service';

const scopes = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
];

@Injectable()
export class MailboxService {
  constructor(private readonly prisma: PrismaService) {}

  private config() {
    const clientId = process.env.GMAIL_CLIENT_ID;
    const clientSecret = process.env.GMAIL_CLIENT_SECRET;
    const redirectUri = process.env.GMAIL_REDIRECT_URI;
    const key = process.env.MAILBOX_ENCRYPTION_KEY;
    if (!clientId || !clientSecret || !redirectUri || !key || !/^[a-f0-9]{64}$/i.test(key)) {
      throw new ServiceUnavailableException('Gmail OAuth is not configured on the server.');
    }
    return { clientId, clientSecret, redirectUri, key: Buffer.from(key, 'hex') };
  }

  private client() {
    const config = this.config();
    return new google.auth.OAuth2(config.clientId, config.clientSecret, config.redirectUri);
  }

  private encrypt(value: string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.config().key, iv);
    const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return `${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${data.toString('base64url')}`;
  }

  private decrypt(value: string) {
    const [ivText, tagText, dataText] = value.split('.');
    if (!ivText || !tagText || !dataText) throw new Error('Invalid stored token');
    const decipher = createDecipheriv('aes-256-gcm', this.config().key, Buffer.from(ivText, 'base64url'));
    decipher.setAuthTag(Buffer.from(tagText, 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(dataText, 'base64url')), decipher.final()]).toString('utf8');
  }

  async status(organizationId: string) {
    const connection = await this.prisma.mailboxConnection.findUnique({ where: { organizationId }, select: { email: true, provider: true, connectedAt: true, scopes: true } });
    const configured = Boolean(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_REDIRECT_URI && /^[a-f0-9]{64}$/i.test(process.env.MAILBOX_ENCRYPTION_KEY || ''));
    return { configured, connected: Boolean(connection), connection };
  }

  async start(organizationId: string, userId: string) {
    const client = this.client();
    const state = randomBytes(32).toString('base64url');
    const hash = createHash('sha256').update(state).digest('hex');
    await this.prisma.mailboxOAuthState.create({ data: { hash, organizationId, userId, expiresAt: new Date(Date.now() + 10 * 60_000) } });
    const url = client.generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: scopes, state });
    return { url };
  }

  async callback(code?: string, state?: string, error?: string) {
    if (error) throw new BadRequestException('Google did not authorize the mailbox.');
    if (!code || !state || state.length > 256) throw new BadRequestException('Invalid OAuth callback.');
    const hash = createHash('sha256').update(state).digest('hex');
    const pending = await this.prisma.mailboxOAuthState.findUnique({ where: { hash } });
    if (!pending || pending.expiresAt < new Date()) throw new BadRequestException('Mailbox authorization expired. Start again.');
    await this.prisma.mailboxOAuthState.delete({ where: { hash } });
    const membership = await this.prisma.membership.findUnique({ where: { userId_organizationId: { userId: pending.userId, organizationId: pending.organizationId } } });
    if (!membership) throw new BadRequestException('Workspace membership changed. Start mailbox authorization again.');
    const client = this.client();
    let refreshToken: string;
    let email: string;
    try {
      const response = await client.getToken(code);
      const granted = new Set((response.tokens.scope || '').split(' '));
      if (!scopes.every((scope) => granted.has(scope))) throw new Error('Required Gmail scopes were not granted');
      if (!response.tokens.refresh_token) throw new Error('No refresh token returned');
      refreshToken = response.tokens.refresh_token;
      client.setCredentials(response.tokens);
      const profile = await google.gmail({ version: 'v1', auth: client }).users.getProfile({ userId: 'me' });
      if (!profile.data.emailAddress) throw new Error('No Gmail address returned');
      email = profile.data.emailAddress;
    } catch {
      throw new ServiceUnavailableException('Google mailbox verification failed. Reconnect and grant access.');
    }
    await this.prisma.mailboxConnection.upsert({
      where: { organizationId: pending.organizationId },
      create: { organizationId: pending.organizationId, email, refreshTokenCiphertext: this.encrypt(refreshToken), scopes },
      update: { email, refreshTokenCiphertext: this.encrypt(refreshToken), scopes, connectedAt: new Date() },
    });
  }

  async disconnect(organizationId: string) {
    const connection = await this.prisma.mailboxConnection.findUnique({ where: { organizationId } });
    if (!connection) return { disconnected: true, providerRevoked: true };
    let providerRevoked = false;
    try {
      await this.client().revokeToken(this.decrypt(connection.refreshTokenCiphertext));
      providerRevoked = true;
    } catch { /* Local removal still prevents LeadPilot from using the mailbox. */ }
    await this.prisma.mailboxConnection.deleteMany({ where: { organizationId } });
    return { disconnected: true, providerRevoked };
  }
}
