import { BadRequestException, ConflictException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { google } from 'googleapis';
import { PrismaService } from '../database/prisma.service';

const scopes = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
];
const zohoScopes = ['ZohoMail.accounts.READ', 'ZohoMail.messages.READ', 'ZohoMail.messages.CREATE'];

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

  private zohoConfig() {
    const clientId = process.env.ZOHO_CLIENT_ID;
    const clientSecret = process.env.ZOHO_CLIENT_SECRET;
    const redirectUri = process.env.ZOHO_REDIRECT_URI;
    const key = process.env.MAILBOX_ENCRYPTION_KEY;
    if (!clientId || !clientSecret || !redirectUri || !key || !/^[a-f0-9]{64}$/i.test(key)) {
      throw new ServiceUnavailableException('Zoho OAuth is not configured on the server.');
    }
    return { clientId, clientSecret, redirectUri };
  }

  private tokenKey() {
    const key = process.env.MAILBOX_ENCRYPTION_KEY;
    if (!key || !/^[a-f0-9]{64}$/i.test(key)) throw new ServiceUnavailableException('Mailbox encryption is not configured.');
    return Buffer.from(key, 'hex');
  }

  private encrypt(value: string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.tokenKey(), iv);
    const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return `${iv.toString('base64url')}.${cipher.getAuthTag().toString('base64url')}.${data.toString('base64url')}`;
  }

  private decrypt(value: string) {
    const [ivText, tagText, dataText] = value.split('.');
    if (!ivText || !tagText || !dataText) throw new Error('Invalid stored token');
    const decipher = createDecipheriv('aes-256-gcm', this.tokenKey(), Buffer.from(ivText, 'base64url'));
    decipher.setAuthTag(Buffer.from(tagText, 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(dataText, 'base64url')), decipher.final()]).toString('utf8');
  }

  async zohoSession(organizationId: string) {
    const account = await this.prisma.mailboxConnection.findUnique({ where: { organizationId } });
    if (account?.provider !== 'zoho' || !account.accountId) throw new BadRequestException('Connect Zoho Mail first.');
    const config = this.zohoConfig();
    const body = new URLSearchParams({
      grant_type: 'refresh_token', refresh_token: this.decrypt(account.refreshTokenCiphertext),
      client_id: config.clientId, client_secret: config.clientSecret,
    });
    const token = await fetch('https://accounts.zoho.com/oauth/v2/token', { method: 'POST', body, signal: AbortSignal.timeout(10000) });
    const auth = await token.json() as { access_token?: string };
    if (!token.ok || !auth.access_token) throw new ServiceUnavailableException('Zoho authorization failed. Reconnect the mailbox.');
    const base = 'https://mail.zoho.com/api/accounts/' + encodeURIComponent(account.accountId);
    const request = async <T>(path: string, content?: Record<string, string>) => {
      const response = await fetch(base + path, {
        method: content ? 'POST' : 'GET',
        headers: { Authorization: 'Zoho-oauthtoken ' + auth.access_token, 'Content-Type': 'application/json' },
        body: content ? JSON.stringify(content) : undefined,
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json() as { status?: { code: number }; data?: T };
      if (!response.ok || result.status?.code !== 200) throw new ServiceUnavailableException('Zoho could not confirm this mailbox request.');
      return result.data;
    };
    return { accountId: account.accountId, email: account.email, request };
  }

  async sendZoho(organizationId: string, sender: string, recipient: string, subject: string, text: string) {
    const session = await this.zohoSession(organizationId);
    if (session.email !== sender) throw new BadRequestException('Reconnect the reviewed Zoho mailbox.');
    const data = await session.request<{ mailId?: string }>('/messages', {
      fromAddress: sender, toAddress: recipient, subject, content: text, mailFormat: 'plaintext',
    });
    return typeof data?.mailId === 'string' && /^<[^<>\s]+>$/.test(data.mailId) ? data.mailId : null;
  }

  async status(organizationId: string) {
    const connection = await this.prisma.mailboxConnection.findUnique({ where: { organizationId }, select: { email: true, provider: true, connectedAt: true, scopes: true, replyMode: true } });
    const keyReady = /^[a-f0-9]{64}$/i.test(process.env.MAILBOX_ENCRYPTION_KEY || '');
    const providers = {
      gmail: Boolean(keyReady && process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_REDIRECT_URI),
      zoho: Boolean(keyReady && process.env.ZOHO_CLIENT_ID && process.env.ZOHO_CLIENT_SECRET && process.env.ZOHO_REDIRECT_URI),
    };
    return { configured: providers.gmail || providers.zoho, providers, connected: Boolean(connection), connection };
  }

  async start(organizationId: string, userId: string) {
    const client = this.client();
    await this.ensureNoOtherProvider(organizationId, 'gmail');
    const state = randomBytes(32).toString('base64url');
    const hash = createHash('sha256').update(state).digest('hex');
    await this.prisma.mailboxOAuthState.create({ data: { hash, provider: 'gmail', organizationId, userId, expiresAt: new Date(Date.now() + 10 * 60_000) } });
    const url = client.generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: scopes, state });
    return { url };
  }

  private async ensureNoOtherProvider(organizationId: string, provider: string) {
    const current = await this.prisma.mailboxConnection.findUnique({ where: { organizationId } });
    if (current && current.provider !== provider) throw new ConflictException(`Disconnect ${current.provider} before connecting ${provider}.`);
  }

  async startZoho(organizationId: string, userId: string) {
    const config = this.zohoConfig();
    await this.ensureNoOtherProvider(organizationId, 'zoho');
    const state = randomBytes(32).toString('base64url');
    const hash = createHash('sha256').update(state).digest('hex');
    await this.prisma.mailboxOAuthState.create({ data: { hash, provider: 'zoho', organizationId, userId, expiresAt: new Date(Date.now() + 10 * 60_000) } });
    const url = new URL('https://accounts.zoho.com/oauth/v2/auth');
    url.searchParams.set('client_id', config.clientId);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('redirect_uri', config.redirectUri);
    url.searchParams.set('scope', zohoScopes.join(','));
    url.searchParams.set('access_type', 'offline');
    url.searchParams.set('state', state);
    return { url: url.toString() };
  }

  async callback(code?: string, state?: string, error?: string) {
    if (error) throw new BadRequestException('Google did not authorize the mailbox.');
    if (!code || !state || state.length > 256) throw new BadRequestException('Invalid OAuth callback.');
    const hash = createHash('sha256').update(state).digest('hex');
    const pending = await this.prisma.mailboxOAuthState.findUnique({ where: { hash } });
    if (!pending || pending.provider !== 'gmail' || pending.expiresAt < new Date()) throw new BadRequestException('Mailbox authorization expired. Start again.');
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
      update: { provider: 'gmail', email, accountId: null, refreshTokenCiphertext: this.encrypt(refreshToken), scopes, connectedAt: new Date() },
    });
  }

  async callbackZoho(code?: string, state?: string, error?: string) {
    if (error) throw new BadRequestException('Zoho did not authorize the mailbox.');
    if (!code || !state || state.length > 256) throw new BadRequestException('Invalid OAuth callback.');
    const hash = createHash('sha256').update(state).digest('hex');
    const pending = await this.prisma.mailboxOAuthState.findUnique({ where: { hash } });
    if (!pending || pending.provider !== 'zoho' || pending.expiresAt < new Date()) throw new BadRequestException('Mailbox authorization expired. Start again.');
    await this.prisma.mailboxOAuthState.delete({ where: { hash } });
    const membership = await this.prisma.membership.findUnique({ where: { userId_organizationId: { userId: pending.userId, organizationId: pending.organizationId } } });
    if (!membership) throw new BadRequestException('Workspace membership changed. Start mailbox authorization again.');
    await this.ensureNoOtherProvider(pending.organizationId, 'zoho');
    const config = this.zohoConfig();
    let refreshToken: string;
    let accountId: string;
    let email: string;
    try {
      const body = new URLSearchParams({ grant_type: 'authorization_code', client_id: config.clientId, client_secret: config.clientSecret, redirect_uri: config.redirectUri, code });
      const tokenResponse = await fetch('https://accounts.zoho.com/oauth/v2/token', { method: 'POST', body, signal: AbortSignal.timeout(10000) });
      const token = await tokenResponse.json() as { access_token?: string; refresh_token?: string; error?: string };
      if (!tokenResponse.ok || !token.access_token || !token.refresh_token) throw new Error('Zoho token exchange failed');
      refreshToken = token.refresh_token;
      const accountResponse = await fetch('https://mail.zoho.com/api/accounts', { headers: { Authorization: `Zoho-oauthtoken ${token.access_token}`, Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
      const accounts = await accountResponse.json() as { data?: Array<{ accountId?: string; primaryEmailAddress?: string; mailboxAddress?: string }> };
      if (!accountResponse.ok || !accounts.data?.length) throw new Error('Zoho account lookup failed');
      const account = accounts.data.find((item) => item.primaryEmailAddress) || accounts.data[0];
      if (!account.accountId || !(account.primaryEmailAddress || account.mailboxAddress)) throw new Error('Zoho mailbox identity missing');
      accountId = String(account.accountId);
      email = account.primaryEmailAddress || account.mailboxAddress!;
    } catch {
      throw new ServiceUnavailableException('Zoho mailbox verification failed. Check the client, callback URL, and Mail permissions.');
    }
    await this.prisma.mailboxConnection.upsert({
      where: { organizationId: pending.organizationId },
      create: { organizationId: pending.organizationId, provider: 'zoho', email, accountId, refreshTokenCiphertext: this.encrypt(refreshToken), scopes: zohoScopes },
      update: { provider: 'zoho', email, accountId, refreshTokenCiphertext: this.encrypt(refreshToken), scopes: zohoScopes, connectedAt: new Date(), replyMode: "OFF", replyModeSince: null },
    });
  }

  async disconnect(organizationId: string) {
    const connection = await this.prisma.mailboxConnection.findUnique({ where: { organizationId } });
    if (!connection) return { disconnected: true, providerRevoked: true };
    let providerRevoked = false;
    try {
      if (connection.provider === 'gmail') await this.client().revokeToken(this.decrypt(connection.refreshTokenCiphertext));
      else if (connection.provider === 'zoho') {
        const token = this.decrypt(connection.refreshTokenCiphertext);
        const url = new URL('https://accounts.zoho.com/oauth/v2/token/revoke');
        url.searchParams.set('token', token);
        const result = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(10000) });
        if (!result.ok) throw new Error('Zoho token revocation failed');
      } else throw new Error('Unknown mailbox provider');
      providerRevoked = true;
    } catch { /* Local removal still prevents LeadPilot from using the mailbox. */ }
    await this.prisma.mailboxConnection.deleteMany({ where: { organizationId } });
    return { disconnected: true, providerRevoked };
  }
}
