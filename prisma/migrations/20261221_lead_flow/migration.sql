CREATE TABLE "LeadFlow" (
 "leadId" TEXT PRIMARY KEY REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "recipient" TEXT, "subject" TEXT NOT NULL, "body" TEXT NOT NULL,
 "state" TEXT NOT NULL DEFAULT 'DRAFT', "sender" TEXT, "acceptedAt" TIMESTAMP(3),
 "meetingAt" TIMESTAMP(3), "reply" TEXT, "updatedAt" TIMESTAMP(3) NOT NULL
);