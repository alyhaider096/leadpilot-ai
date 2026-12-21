ALTER TABLE "MailboxConnection" ADD COLUMN "replyMode" TEXT NOT NULL DEFAULT 'OFF', ADD COLUMN "replyModeSince" TIMESTAMP(3);
ALTER TABLE "LeadFlow" ADD COLUMN "sentMailId" TEXT, ADD COLUMN "autoReplyClaimedAt" TIMESTAMP(3);
CREATE TABLE "LeadReply" (
    "leadId" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "sender" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "body" TEXT NOT NULL,
    "intent" TEXT NOT NULL,
    "draft" TEXT,
    "state" TEXT NOT NULL DEFAULT 'RECEIVED',
    CONSTRAINT "LeadReply_pkey" PRIMARY KEY ("leadId", "messageId"),
    CONSTRAINT "LeadReply_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "LeadFlow"("leadId") ON DELETE CASCADE ON UPDATE CASCADE
);
