ALTER TABLE "Lead" ADD COLUMN "targetIndustry" TEXT, ADD COLUMN "targetGeography" TEXT, ADD COLUMN "reviewState" TEXT, ADD COLUMN "reviewSummary" JSONB;
CREATE INDEX "Lead_reviewState_idx" ON "Lead"("reviewState");
