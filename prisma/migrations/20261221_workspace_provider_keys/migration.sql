CREATE TABLE "ProviderKey" (
  "organizationId" TEXT NOT NULL REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "provider" TEXT NOT NULL,
  "ciphertext" TEXT NOT NULL,
  "model" TEXT,
  PRIMARY KEY ("organizationId", "provider")
);
