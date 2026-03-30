-- Add enum to track confirmed detailed-analysis payments.
CREATE TYPE "DetailedAnalysisPaymentStatus" AS ENUM ('confirmed');

-- Create table for Stripe-confirmed detailed-analysis payments.
CREATE TABLE "DetailedAnalysisPayment" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "featureKey" VARCHAR(80) NOT NULL,
  "status" "DetailedAnalysisPaymentStatus" NOT NULL,
  "profileSnapshotHash" CHAR(64) NOT NULL,
  "stripeEventId" VARCHAR(120) NOT NULL,
  "stripeEventType" VARCHAR(120) NOT NULL,
  "stripeCheckoutSessionId" VARCHAR(120) NOT NULL,
  "stripePaymentIntentId" VARCHAR(120),
  "amountTotal" INTEGER NOT NULL,
  "currency" VARCHAR(16) NOT NULL,
  "paidAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "DetailedAnalysisPayment_pkey" PRIMARY KEY ("id")
);

-- Enforce idempotency across event replays and session-level duplication.
CREATE UNIQUE INDEX "DetailedAnalysisPayment_stripeEventId_key" ON "DetailedAnalysisPayment"("stripeEventId");
CREATE UNIQUE INDEX "DetailedAnalysisPayment_stripeCheckoutSessionId_key" ON "DetailedAnalysisPayment"("stripeCheckoutSessionId");
CREATE INDEX "detail_payments_user_profile_created_idx" ON "DetailedAnalysisPayment"("userId", "profileId", "createdAt");
CREATE INDEX "detail_payments_profile_paid_at_idx" ON "DetailedAnalysisPayment"("profileId", "paidAt");

-- Payment records are always tied to existing users and saved profiles.
ALTER TABLE "DetailedAnalysisPayment"
ADD CONSTRAINT "DetailedAnalysisPayment_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "DetailedAnalysisPayment"
ADD CONSTRAINT "DetailedAnalysisPayment_profileId_fkey"
FOREIGN KEY ("profileId") REFERENCES "Profile"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
