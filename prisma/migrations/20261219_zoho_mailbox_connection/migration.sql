ALTER TABLE "MailboxConnection" ADD COLUMN "accountId" TEXT;
ALTER TABLE "MailboxOAuthState" ADD COLUMN "provider" TEXT NOT NULL DEFAULT 'gmail';
