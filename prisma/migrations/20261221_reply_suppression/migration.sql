
ALTER TABLE "LeadFlow" ADD COLUMN "replyIntent" TEXT;
CREATE TABLE "SuppressedRecipient" (
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "email" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("organizationId", "email")
);
