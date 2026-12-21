import { BadRequestException, ConflictException, ServiceUnavailableException } from "@nestjs/common";
import type { LeadFlow } from "@prisma/client";
import type { PrismaService } from "../database/prisma.service";
import type { MailboxService } from "../mailbox/mailbox.service";
import type { EmailVerificationAgent } from "../agents/email-verification.agent";

export async function dispatchReviewed(
  deps: { db: PrismaService; mailbox: MailboxService; verifier: EmailVerificationAgent },
  organizationId: string, leadId: string, flow: Pick<LeadFlow, "state" | "recipient" | "subject" | "body" | "updatedAt">,
  sender: string, scheduled = false,
) {
  const { db, mailbox, verifier } = deps;
  const { recipient, subject, body } = flow;
  if (!recipient) throw new BadRequestException("Add the reviewed recipient first.");
  const { connection } = await mailbox.status(organizationId);
  if (connection?.provider !== "zoho" || connection.email !== sender) throw new BadRequestException("Check the connected sender.");
  if (!(await verifier.run(recipient)).valid) throw new BadRequestException("Recipient domain MX could not be validated.");
  const email = recipient.trim().toLowerCase();
  if (await db.suppressedRecipient.findUnique({ where: { organizationId_email: { organizationId, email } }, select: { email: true } })) {
    throw new ConflictException("This recipient has opted out.");
  }
  const claim = await db.leadFlow.updateMany({
    where: { leadId, state: scheduled ? "QUEUED" : "DRAFT", updatedAt: flow.updatedAt,
      lead: { organizationId, status: "APPROVED",
        ...(scheduled ? { organization: { mailboxConnection: { is: { provider: "zoho", email: sender, replyMode: "AUTOPILOT" } } } } : {}) },
    },
    data: { state: "SENDING", sender },
  });
  if (!claim.count) throw new ConflictException("Draft changed, was submitted, or the pilot is off.");
  let sentMailId: string | null;
  try { sentMailId = await mailbox.sendZoho(organizationId, sender, recipient, subject, body); }
  catch {
    await db.leadFlow.update({ where: { leadId }, data: { state: "UNKNOWN" } });
    throw new ServiceUnavailableException("Check Zoho Sent. Acceptance is unknown and retry is locked.");
  }
  await db.lead.update({
    where: { id: leadId, organizationId }, data: {
      status: "CONTACTED", flow: { update: { state: "ACCEPTED", acceptedAt: new Date(), sentMailId } },
    },
  });
  return { notice: "Zoho accepted this email. Delivery is unconfirmed." };
}
