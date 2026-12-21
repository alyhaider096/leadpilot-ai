import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { LeadReply, Prisma } from "@prisma/client";
import { z } from "zod";
import { cleanReplyText, GroundedDraftingService } from "./grounded-drafting.service";
import { PrismaService } from "../database/prisma.service";
import { MailboxService } from "../mailbox/mailbox.service";

export const replyMode = z.enum(["OFF", "REVIEW", "AUTOPILOT"]);
export function usesN8n(organizationId: string) {
  return process.env.N8N_MAILBOX_ORGANIZATION_ID === organizationId && (process.env.N8N_MAILBOX_SYNC_TOKEN?.length ?? 0) >= 32;
}

const canReadInbox = (scopes: string[]) => scopes.includes("ZohoMail.messages.READ") || scopes.includes("ZohoMail.messages.ALL");
type MailSession = Awaited<ReturnType<MailboxService["zohoSession"]>>;
type Message = { folderId: string; messageId: string; fromAddress: string; subject: string; receivedTime?: string | number; receivedtime?: string | number };
type Headers = Record<string, string[]>;

export function replyIntent(body: string) {
  if (/\b(?:unsubscribe|remove me|do not contact me|stop emailing me|take me off your list)\b/i.test(body)) return "opt-out";
  if (/\b(?:no thanks|not interested)\b/i.test(body)) return "not interested";
  if (/^(?:hi[,!]?\s+)?(?:yes[,!]?\s+)?(?:i am interested|i.m interested|we are interested|we.re interested|interested)[!.]?$/i.test(body.trim())) return "interested";
  return "needs review";
}

function header(headers: Headers, name: string) {
  return Object.entries(headers).filter(([key]) => key.toLowerCase() === name)
    .flatMap(([, value]) => Array.isArray(value) ? value.filter(item => typeof item === "string") : []);
}

export function isMatchedReply(headers: Headers, mailId: string) {
  const ids = header(headers, "in-reply-to").flatMap(value => value.match(/<[^<>\s]+>/g) ?? []);
  const automatic = header(headers, "auto-submitted").some(value => value.toLowerCase().trim() !== "no");
  const bulk = header(headers, "precedence").some(value => /^(?:bulk|junk|list)$/i.test(value.trim()));
  return ids.length === 1 && ids[0] === mailId && !automatic && !bulk && !header(headers, "list-id").length;
}

@Injectable()
export class ZohoRepliesService {
  private readonly running = new Set<string>();

  constructor(private readonly db: PrismaService, private readonly mailbox: MailboxService, private readonly drafts: GroundedDraftingService) {}

  async status(organizationId: string) {
    const account = await this.db.mailboxConnection.findUnique({ where: { organizationId } });
    const recent = await this.db.leadReply.findMany({ where: { flow: { lead: { organizationId } } },
      orderBy: { receivedAt: "desc" }, take: 10,
      select: { leadId: true, messageId: true, sender: true, subject: true, receivedAt: true, body: true, intent: true, state: true, draft: true },
    });
    return { mode: account?.replyMode ?? "OFF", connected: account?.provider === "zoho",
      schedulerConfigured: process.env.ZOHO_INBOX_SCHEDULER !== "off" || usesN8n(organizationId),
      inboxPermission: account?.provider === "zoho" && canReadInbox(account.scopes), recent };
  }

  async setMode(organizationId: string, mode: z.infer<typeof replyMode>) {
    const account = await this.db.mailboxConnection.findUnique({ where: { organizationId } });
    if (account?.provider !== "zoho" || (mode !== "OFF" && !canReadInbox(account.scopes))) {
      throw new BadRequestException("Reconnect Zoho Mail to grant message-read access.");
    }
    if (mode !== account.replyMode) {
      await this.db.$transaction(async tx => {
        await tx.mailboxConnection.update({ where: { organizationId }, data: { replyMode: mode, replyModeSince: new Date() } });
        if (mode !== "AUTOPILOT") await tx.leadFlow.updateMany({ where: { lead: { organizationId }, state: "QUEUED" }, data: { state: "DRAFT" } });
      });
    }
    return this.status(organizationId);
  }

  async sync(organizationId: string, scheduled = false, leadId?: string) {
    if (this.running.has(organizationId)) throw new ConflictException("Inbox sync is already running.");
    this.running.add(organizationId);
    try {
      const settings = await this.db.mailboxConnection.findUnique({ where: { organizationId } });
      if (scheduled && (!settings || settings.replyMode === "OFF")) return { imported: 0, sent: 0 };
      if (settings?.provider !== "zoho" || !canReadInbox(settings.scopes)) {
        throw new BadRequestException("Reconnect Zoho Mail to grant message-read access.");
      }
      const flows = await this.db.leadFlow.findMany({ where: { lead: { organizationId }, state: "ACCEPTED", ...(leadId ? { leadId } : {}),
        sender: settings.email, sentMailId: { not: null }, recipient: { not: null } },
        select: { leadId: true, recipient: true, sentMailId: true, acceptedAt: true },
      });
      if (!flows.length) return { imported: 0, sent: 0 };
      const session = await this.mailbox.zohoSession(organizationId);
      const query = new URLSearchParams({ searchKey: "in:Inbox", limit: "50", receivedTime: String(Date.now()) });
      const messages = await session.request<Message[]>("/messages/search?" + query) ?? [];
      if (!Array.isArray(messages)) throw new BadRequestException("Zoho returned an unexpected inbox search response.");
      const imported: LeadReply[] = [];
      for (const message of [...messages].reverse()) {
        if (typeof message.messageId !== "string" || !/^\d+$/.test(message.messageId) ||
          typeof message.folderId !== "string" || !/^\d+$/.test(message.folderId) || typeof message.fromAddress !== "string") continue;
        const sender = message.fromAddress.trim().toLowerCase();
        const receivedAt = new Date(Number(message.receivedTime ?? message.receivedtime ?? Number.NaN));
        if (!Number.isFinite(receivedAt.valueOf())) continue;
        const possible = flows.filter(flow => flow.recipient?.trim().toLowerCase() === sender && flow.acceptedAt && receivedAt >= flow.acceptedAt);
        if (!possible.length) continue;
        const seen = await this.db.leadReply.findFirst({ where: { leadId: { in: possible.map(flow => flow.leadId) }, messageId: message.messageId } });
        if (seen) continue;
        const url = "/folders/" + encodeURIComponent(message.folderId) + "/messages/" + encodeURIComponent(message.messageId);
        const headers = await session.request<{ headerContent?: Headers }>(url + "/header?raw=false");
        const matches = possible.filter(flow => headers?.headerContent && flow.sentMailId && isMatchedReply(headers.headerContent, flow.sentMailId));
        if (matches.length !== 1) continue;
        const content = await session.request<{ content?: string }>(url + "/content?includeBlockContent=true");
        if (typeof content?.content !== "string") continue;
        const body = cleanReplyText(content.content);
        if (!body) continue;
        const record = await this.recordReply(organizationId, { leadId: matches[0].leadId, accountId: session.accountId,
          messageId: message.messageId, sender, subject: (typeof message.subject === "string" ? message.subject : "").replace(/[\r\n]/g, " ").slice(0, 200),
          receivedAt, body, intent: replyIntent(body) });
        if (record) imported.push(record);
      }
      let sent = 0;
      if (settings.replyMode === "AUTOPILOT" && scheduled) {
        const pending = await this.db.leadReply.findMany({ where: {
          state: "RECEIVED", intent: { notIn: ["opt-out", "not interested"] }, accountId: session.accountId,
          receivedAt: { gte: settings.replyModeSince ?? new Date() },
          draft: null, flow: { lead: { organizationId }, autoReplyClaimedAt: null },
        }, orderBy: { receivedAt: "desc" }, take: 3 });
        for (const reply of pending) {
          if (sent === 1) break;
          const generated = await this.draft(organizationId, reply.leadId, reply.messageId).catch(() => null);
          if (generated && await this.autoAcknowledge(organizationId, session, reply, generated)) sent++;
          break;
        }
      }
      return { imported: imported.length, sent };
    } finally { this.running.delete(organizationId); }
  }

  private async recordReply(organizationId: string, data: Prisma.LeadReplyUncheckedCreateInput) {
    try {
      return await this.db.$transaction(async tx => {
        const record = await tx.leadReply.create({ data });
        await tx.leadFlow.update({ where: { leadId: record.leadId }, data: { reply: record.body, replyIntent: record.intent } });
        await tx.lead.updateMany({ where: { id: record.leadId, organizationId, reviewState: "DONE" }, data: { reviewState: "PENDING" } });
        if (record.intent === "opt-out") {
          const key = { organizationId, email: record.sender };
          await tx.suppressedRecipient.upsert({ where: { organizationId_email: key }, create: key, update: {} });
        }
        return record;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return null;
      throw error;
    }
  }

  private async autoAcknowledge(organizationId: string, session: MailSession, reply: LeadReply, generated: { draft: string; bookingLinkIncluded: boolean }) {
    if (reply.sender.trim().toLowerCase() === session.email.trim().toLowerCase()) return false;
    const asksOnlyForLink = /^(?:hi[,!]?\s+)?(?:please\s+)?(?:send|share) (?:me |us )?(?:your |the |a )?(?:booking|scheduling|calendar) link[!.?]?$/i.test(cleanReplyText(reply.body));
    if (reply.intent !== "interested" && !(asksOnlyForLink && generated.bookingLinkIncluded)) return false;
    const draft = reply.intent === "interested" ? "Hi, thanks for getting back to us. What would you like us to cover first?" : generated.draft;
    const settings = await this.db.mailboxConnection.findUnique({ where: { organizationId } });
    if (settings?.replyMode !== "AUTOPILOT" || settings.accountId !== session.accountId ||
      !settings.replyModeSince || reply.receivedAt < settings.replyModeSince) return false;
    if (await this.db.suppressedRecipient.findUnique({ where: { organizationId_email: { organizationId, email: reply.sender } } })) return false;
    const key = { leadId: reply.leadId, messageId: reply.messageId };
    const claimed = await this.db.$transaction(async tx => {
      const claim = await tx.leadReply.updateMany({ where: { ...key, state: "RECEIVED" }, data: { draft, state: "SENDING" } });
      if (!claim.count) return false;
      const flow = await tx.leadFlow.updateMany({ where: { leadId: reply.leadId, lead: { organizationId },
        state: "ACCEPTED", reply: reply.body, autoReplyClaimedAt: null }, data: { autoReplyClaimedAt: new Date() } });
      if (!flow.count) {
        await tx.leadReply.update({ where: { leadId_messageId: key }, data: { draft: generated.draft, state: "RECEIVED" } });
        return false;
      }
      return true;
    });
    if (!claimed) return false;
    return this.submit(session, reply, draft);
  }

  async sendReviewed(organizationId: string, leadId: string, messageId: string, draft: string) {
    const reply = await this.db.leadReply.findFirst({ where: { leadId, messageId, flow: { lead: { organizationId } } } });
    if (!reply) throw new NotFoundException("Reply not found.");
    if (reply.state !== "RECEIVED" || draft !== reply.draft || ["opt-out", "not interested"].includes(reply.intent)) {
      throw new ConflictException("Review the latest saved reply draft before sending.");
    }
    const session = await this.mailbox.zohoSession(organizationId);
    if (reply.accountId !== session.accountId || await this.db.suppressedRecipient.findUnique({
      where: { organizationId_email: { organizationId, email: reply.sender } },
    })) throw new ConflictException("The mailbox changed or the recipient is suppressed.");
    const claim = await this.db.leadReply.updateMany({ where: { leadId, messageId, draft, state: "RECEIVED" }, data: { state: "SENDING" } });
    if (!claim.count) throw new ConflictException("This reply already changed or was submitted.");
    return { accepted: await this.submit(session, reply, draft) };
  }

  private async submit(session: MailSession, reply: LeadReply, draft: string) {
    const key = { leadId: reply.leadId, messageId: reply.messageId };
    try {
      await session.request("/messages/" + encodeURIComponent(reply.messageId), { fromAddress: session.email,
        toAddress: reply.sender, subject: /^re:/i.test(reply.subject) ? reply.subject : "Re: " + reply.subject,
        content: draft, mailFormat: "plaintext", action: "reply" });
    } catch {
      await this.db.leadReply.update({ where: { leadId_messageId: key }, data: { state: "UNKNOWN" } });
      return false;
    }
    await this.db.leadReply.update({ where: { leadId_messageId: key }, data: { state: "SENT" } });
    return true;
  }

  async draft(organizationId: string, leadId: string, messageId: string) {
    const reply = await this.db.leadReply.findFirst({ where: { leadId, messageId, flow: { lead: { organizationId } } },
      include: { flow: { select: { body: true } } } });
    if (!reply) throw new NotFoundException("Reply not found.");
    if (reply.state !== "RECEIVED" || ["opt-out", "not interested"].includes(reply.intent)) {
      throw new ConflictException("This reply is closed or already handled.");
    }
    const result = await this.drafts.reply(organizationId, { original: reply.flow.body, inbound: reply.body, subject: reply.subject });
    await this.db.leadReply.updateMany({ where: { leadId, messageId, state: "RECEIVED" }, data: { draft: result.body } });
    return { draft: result.body, provider: result.provider, bookingLinkIncluded: result.bookingLinkIncluded };
  }
}
