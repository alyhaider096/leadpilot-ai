import { BadRequestException, Body, ConflictException, Controller, Get, NotFoundException, Param, Post, Req, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard } from '../auth/auth.guard';
import { AuthRequest } from '../auth/auth.types';
import { PrismaService } from '../database/prisma.service';
import { MailboxService } from '../mailbox/mailbox.service';

const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('draft'), link: z.string().trim().max(500).url(), timeZone: z.string().min(1).max(100) }),
  z.object({ action: z.literal('send'), revision: z.string().datetime(), approved: z.literal(true) }),
]);

@Controller('api/meeting-invites')
@UseGuards(AuthGuard)
export class MeetingInviteController {
  constructor(private readonly db: PrismaService, private readonly mailbox: MailboxService) {}

  private async getLead(organizationId: string, id: string) {
    const lead = await this.db.lead.findFirst({ where: { organizationId, id }, include: { flow: true, meetingInvite: true } });
    if (!lead) throw new NotFoundException('Lead not found.');
    return lead;
  }

  @Get(':id')
  async get(@Req() request: AuthRequest, @Param('id') id: string) {
    const lead = await this.getLead(request.auth.organizationId, id);
    return { invite: lead.meetingInvite };
  }

  @Post(':id')
  async run(@Req() request: AuthRequest, @Param('id') id: string, @Body() body: unknown) {
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException('Enter a meeting link or approve the displayed invitation.');
    const { organizationId } = request.auth;
    const lead = await this.getLead(organizationId, id);
    const flow = lead.flow;
    if (flow?.state !== 'ACCEPTED' || !flow.meetingAt || !flow.recipient) throw new BadRequestException('First record an agreed meeting time for a contacted lead.');
    if (flow.meetingAt.getTime() <= Date.now()) throw new BadRequestException('The agreed meeting time has passed.');
    const { connection } = await this.mailbox.status(organizationId);
    if (connection?.provider !== 'zoho') throw new BadRequestException('Connect Zoho Mail in Settings.');
    const action = parsed.data;

    if (action.action === 'draft') {
      const link = new URL(action.link);
      if (link.protocol !== 'https:' || link.username || link.password || link.host !== 'meet.google.com' || !/^\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?$/.test(link.pathname)) {
        throw new BadRequestException('Paste a Google Meet guest link in the format https://meet.google.com/abc-defg-hij.');
      }
      let when: string;
      try {
        when = new Intl.DateTimeFormat('en-GB', {
          dateStyle: 'full', timeStyle: 'short', timeZone: action.timeZone,
        }).format(flow.meetingAt);
      } catch {
        throw new BadRequestException('Enter a valid time zone, such as Europe/London.');
      }
      if (lead.meetingInvite && lead.meetingInvite.state !== 'DRAFT') throw new ConflictException('This invitation was already submitted. Check Zoho Sent.');
      const organization = await this.db.organization.findUniqueOrThrow({ where: { id: organizationId }, select: { name: true } });
      const name = organization.name.replace(/[\r\n]+/g, ' ').trim();
      const fields = {
        meetingAt: flow.meetingAt,
        recipient: flow.recipient,
        sender: connection.email,
        subject: 'Meeting confirmation with ' + name,
        body: "Hi,\n\nHere's the link for our agreed meeting on " + when + ' (' + action.timeZone + ').\n\nJoin via Google Meet: ' + link.origin + link.pathname + '\n\nSee you then,\n' + name,
      };
      const invite = await this.db.meetingInvite.upsert({
        where: { leadId: id, state: 'DRAFT' },
        create: { leadId: id, ...fields },
        update: fields,
      });
      return { invite };
    }

    const invite = lead.meetingInvite;
    if (!invite || invite.state !== 'DRAFT' || invite.updatedAt.toISOString() !== new Date(action.revision).toISOString() ||
        invite.sender !== connection.email || invite.recipient !== flow.recipient || +invite.meetingAt !== +flow.meetingAt) {
      throw new ConflictException('The meeting or invitation changed. Prepare and review the invitation again.');
    }
    const blocked = await this.db.suppressedRecipient.findUnique({
      where: { organizationId_email: { organizationId, email: invite.recipient.toLowerCase() } },
      select: { email: true },
    });
    if (blocked) throw new ConflictException('This recipient has opted out.');
    const claimed = await this.db.meetingInvite.updateMany({
      where: {
        leadId: id, updatedAt: invite.updatedAt, state: 'DRAFT',
        lead: { organizationId, flow: { is: { state: 'ACCEPTED', recipient: invite.recipient, meetingAt: invite.meetingAt } } },
      },
      data: { state: 'SENDING' },
    });
    if (!claimed.count) throw new ConflictException('The invitation changed or was already submitted.');
    try {
      await this.mailbox.sendZoho(organizationId, invite.sender, invite.recipient, invite.subject, invite.body);
    } catch {
      await this.db.meetingInvite.update({ where: { leadId: id }, data: { state: 'UNKNOWN' } });
      throw new ServiceUnavailableException('Check Zoho Sent. The invitation may have been accepted, so retry is locked.');
    }
    return { invite: await this.db.meetingInvite.update({ where: { leadId: id }, data: { state: 'ACCEPTED', acceptedAt: new Date() } }) };
  }
}
