-- AlterTable
ALTER TABLE "ExpertProfile" ADD COLUMN     "education" TEXT,
ADD COLUMN     "equityPreference" TEXT,
ADD COLUMN     "ndaPreference" TEXT,
ADD COLUMN     "notableBrands" TEXT,
ADD COLUMN     "rateRange" TEXT;

-- AlterTable
ALTER TABLE "InvestorProfile" ADD COLUMN     "boardPreference" TEXT;

-- AlterTable
ALTER TABLE "StartupProfile" ADD COLUMN     "equityOfferedPct" DOUBLE PRECISION,
ADD COLUMN     "expertBudget" TEXT,
ADD COLUMN     "expertEngagementModel" TEXT,
ADD COLUMN     "founderBackgrounds" TEXT[],
ADD COLUMN     "keyMetric" TEXT,
ADD COLUMN     "preMoneyValuationUsd" INTEGER,
ADD COLUMN     "previousFunding" TEXT,
ADD COLUMN     "revenueRange" TEXT,
ADD COLUMN     "tractionHighlights" TEXT[];

