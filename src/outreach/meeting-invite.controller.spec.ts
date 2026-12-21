import { MeetingInviteController } from './meeting-invite.controller';

describe('Reviewed meeting invitation', () => {
  const id = 'lead';
  const req = { auth: { organizationId: 'org', userId: 'owner' }, headers: {} };
  const meetingAt = new Date(Date.now() + 3600000);
  const revision = new Date().toISOString();
  const sender = 'sales@example.org';
  const recipient = 'buyer@example.net';
  const initial = { sender, recipient, subject: 'Meeting', body: 'Join https://meet.google.com/abc-defg-hij', meetingAt, state: 'DRAFT', updatedAt: new Date(revision) };

  function setup() {
    const flow = { state: 'ACCEPTED', meetingAt, recipient };
    const lead = { flow, meetingInvite: initial };
    const invite = {
      upsert: jest.fn(async ({ create }) => create),
      updateMany: jest.fn(async () => ({ count: 1 })),
      update: jest.fn(async ({ data }) => ({ ...initial, ...data })),
    };
    const db = {
      lead: { findFirst: jest.fn(async () => lead) },
      organization: { findUniqueOrThrow: async () => ({ name: 'Test workspace' }) },
      suppressedRecipient: { findUnique: jest.fn<Promise<{ email: string } | null>, []>(async () => null) },
      meetingInvite: invite,
    };
    const mailbox = { status: async () => ({ connection: { provider: 'zoho', email: sender } }), sendZoho: jest.fn(async () => undefined) };
    return { api: new MeetingInviteController(db as never, mailbox as never), db, mailbox, invite };
  }

  it('includes the agreed time and link without sending during preparation', async () => {
    const { api, mailbox } = setup();
    const result = await api.run(req, id, { action: 'draft', link: 'https://meet.google.com/abc-defg-hij', timeZone: 'Europe/London' });
    expect(result.invite.body).toContain('Europe/London');
    expect(result.invite.body).toContain('https://meet.google.com/abc-defg-hij');
    expect(mailbox.sendZoho).not.toHaveBeenCalled();
    await expect(api.run(req, id, { action: 'draft', link: 'https://meet.google.com.example.org/abc-defg-hij', timeZone: 'Europe/London' })).rejects.toThrow('Paste a Google Meet');
  });

  it('blocks stale approvals, opted-out recipients and repeat dispatch', async () => {
    const { api, db, invite, mailbox } = setup();
    const approval = { action: 'send', approved: true, revision };
    await expect(api.run(req, id, { ...approval, revision: new Date(0).toISOString() })).rejects.toThrow('changed');
    db.suppressedRecipient.findUnique.mockResolvedValueOnce({ email: recipient });
    await expect(api.run(req, id, approval)).rejects.toThrow('opted out');
    invite.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });
    await expect(api.run(req, id, approval)).resolves.toMatchObject({ invite: { state: 'ACCEPTED' } });
    await expect(api.run(req, id, approval)).rejects.toThrow('already submitted');
    expect(mailbox.sendZoho).toHaveBeenCalledTimes(1);
  });

  it('records an uncertain outcome and requires a Sent check', async () => {
    const { api, invite, mailbox } = setup();
    mailbox.sendZoho.mockRejectedValueOnce(new Error('timeout'));
    await expect(api.run(req, id, { action: 'send', approved: true, revision })).rejects.toThrow('Check Zoho Sent');
    expect(invite.update).toHaveBeenCalledWith({ where: { leadId: id }, data: { state: 'UNKNOWN' } });
  });
});
