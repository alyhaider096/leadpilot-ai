import { ServiceUnavailableException } from '@nestjs/common';
import { MailboxService } from './mailbox.service';

describe('MailboxService', () => {
  const prisma = { mailboxConnection: { findUnique: jest.fn(), deleteMany: jest.fn() }, mailboxOAuthState: { create: jest.fn(), findUnique: jest.fn() } };
  const service = new MailboxService(prisma as never);
  const prior = { ...process.env };
  afterEach(() => { process.env = { ...prior }; jest.clearAllMocks(); });

  it('reports disconnected state without exposing a token', async () => {
    prisma.mailboxConnection.findUnique.mockResolvedValue(null);
    const result = await service.status('org-1');
    expect(result.connected).toBe(false);
    expect(prisma.mailboxConnection.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { organizationId: 'org-1' } }));
  });
  it('refuses OAuth when credentials and encryption are missing', async () => {
    delete process.env.GMAIL_CLIENT_ID;
    await expect(service.start('org-1', 'user-1')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
  it('creates an expiring one-time state for the initiating organization and user', async () => {
    process.env.GMAIL_CLIENT_ID = 'test-client';
    process.env.GMAIL_CLIENT_SECRET = 'test-secret';
    process.env.GMAIL_REDIRECT_URI = 'http://127.0.0.1:3100/api/mailbox/google/callback';
    process.env.MAILBOX_ENCRYPTION_KEY = 'a'.repeat(64);
    prisma.mailboxOAuthState.create.mockResolvedValue({});
    prisma.mailboxConnection.findUnique.mockResolvedValue(null);
    const result = await service.start('org-1', 'user-1');
    expect(result.url).toContain('accounts.google.com');
    expect(prisma.mailboxOAuthState.create).toHaveBeenCalledWith({ data: expect.objectContaining({ organizationId: 'org-1', userId: 'user-1', hash: expect.stringMatching(/^[a-f0-9]{64}$/), expiresAt: expect.any(Date) }) });
  });
  it('starts Zoho authorization with offline access and only the mailbox scopes', async () => {
    process.env.ZOHO_CLIENT_ID = 'test-zoho-client';
    process.env.ZOHO_CLIENT_SECRET = 'test-zoho-secret';
    process.env.ZOHO_REDIRECT_URI = 'http://127.0.0.1:3100/api/mailbox/zoho/callback';
    process.env.MAILBOX_ENCRYPTION_KEY = 'a'.repeat(64);
    prisma.mailboxConnection.findUnique.mockResolvedValue(null);
    prisma.mailboxOAuthState.create.mockResolvedValue({});
    const result = await service.startZoho('org-1', 'user-1');
    const url = new URL(result.url);
    expect(url.origin).toBe('https://accounts.zoho.com');
    expect(url.searchParams.get('scope')).toBe('ZohoMail.accounts.READ,ZohoMail.messages.READ,ZohoMail.messages.CREATE');
    expect(url.searchParams.get('access_type')).toBe('offline');
    expect(prisma.mailboxOAuthState.create).toHaveBeenCalledWith({ data: expect.objectContaining({ provider: 'zoho', organizationId: 'org-1', userId: 'user-1' }) });
  });
  it('removes local mailbox access even when Google revocation is unavailable', async () => {
    prisma.mailboxConnection.findUnique.mockResolvedValue({ organizationId: 'org-1', provider: 'gmail', refreshTokenCiphertext: 'unreadable' });
    prisma.mailboxConnection.deleteMany.mockResolvedValue({ count: 1 });
    const result = await service.disconnect('org-1');
    expect(result).toEqual({ disconnected: true, providerRevoked: false });
    expect(prisma.mailboxConnection.deleteMany).toHaveBeenCalledWith({ where: { organizationId: 'org-1' } });
  });
});
