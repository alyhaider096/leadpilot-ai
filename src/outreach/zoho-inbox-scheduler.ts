import { MailboxService } from "../mailbox/mailbox.service";
import { EmailVerificationAgent } from "../agents/email-verification.agent";
import { GroundedDraftingService } from "./grounded-drafting.service";
import { dispatchReviewed } from "./reviewed-delivery";
import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import { usesN8n, ZohoRepliesService } from "./zoho-replies.service";

@Injectable()
export class ZohoInboxScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(ZohoInboxScheduler.name);
  private timer?: NodeJS.Timeout;
  private busy = false;

  constructor(private readonly db: PrismaService, private readonly replies: ZohoRepliesService,
    private readonly drafts: GroundedDraftingService, private readonly mailbox: MailboxService, private readonly verifier: EmailVerificationAgent) {}

  onApplicationBootstrap() {
    if (process.env.NODE_ENV === "test" || process.env.ZOHO_INBOX_SCHEDULER === "off") return;
    this.timer = setInterval(() => void this.poll(), 5 * 60_000).unref();
  }

  onApplicationShutdown() {
    clearInterval(this.timer);
  }

  async poll() {
    if (this.busy) return;
    this.busy = true;
    try {
      const accounts = await this.db.mailboxConnection.findMany({
        where: { provider: "zoho", replyMode: { in: ["REVIEW", "AUTOPILOT"] } },
        select: { organizationId: true, replyMode: true, email: true },
      });
      for (const { organizationId, replyMode, email } of accounts) {
        if (usesN8n(organizationId)) continue;
        try {
          await this.replies.sync(organizationId, true);
          if (replyMode === "AUTOPILOT") await this.processOutreach(organizationId, email);
        }
        catch { this.logger.warn("A scheduled Zoho sync failed. Check mailbox access or try a manual sync."); }
      }
    } catch {
      this.logger.warn("Could not load accounts for the scheduled Zoho sync.");
    } finally { this.busy = false; }
  }
  async processOutreach(organizationId: string, email: string) {
    const active = await this.db.mailboxConnection.findUnique({ where: { organizationId }, select: { email: true, replyMode: true } });
    if (active?.replyMode !== "AUTOPILOT" || active.email !== email) return;
    const queued = await this.db.leadFlow.findFirst({ where: { state: "QUEUED", sender: email, lead: { organizationId, status: "APPROVED" } }, orderBy: { updatedAt: "asc" } });
    if (queued) await dispatchReviewed({ db: this.db, mailbox: this.mailbox, verifier: this.verifier }, organizationId, queued.leadId, queued, email, true);
    const lead = await this.db.lead.findFirst({ where: { organizationId, status: "APPROVED", flow: null, evidence: { some: { confidence: "VERIFIED" } } },
      include: { evidence: { where: { confidence: "VERIFIED" }, take: 5 } }, orderBy: { discoveredAt: "asc" } });
    if (!lead) return;
    const draft = await this.drafts.first(organizationId, lead.companyName, lead.evidence);
    await this.db.leadFlow.createMany({ data: [{ leadId: lead.id, subject: draft.subject, body: draft.body }], skipDuplicates: true });
  }
}
