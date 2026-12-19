CREATE TABLE "MailboxConnection" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'gmail',
    "email" TEXT NOT NULL,
    "refreshTokenCiphertext" TEXT NOT NULL,
    "scopes" TEXT[],
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MailboxConnection_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "MailboxOAuthState" (
    "hash" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MailboxOAuthState_pkey" PRIMARY KEY ("hash")
);
CREATE UNIQUE INDEX "MailboxConnection_organizationId_key" ON "MailboxConnection"("organizationId");
CREATE INDEX "MailboxOAuthState_expiresAt_idx" ON "MailboxOAuthState"("expiresAt");
ALTER TABLE "MailboxConnection" ADD CONSTRAINT "MailboxConnection_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MailboxOAuthState" ADD CONSTRAINT "MailboxOAuthState_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MailboxOAuthState" ADD CONSTRAINT "MailboxOAuthState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
