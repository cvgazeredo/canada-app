-- Create extension for UUID generation.
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create enum type for competitiveness tier.
CREATE TYPE "CompetitivenessTier" AS ENUM ('high', 'moderate', 'low');

-- Create users table.
CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- Create profiles table.
CREATE TABLE "Profile" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "label" VARCHAR(80) NOT NULL,
  "inputSnapshot" JSONB NOT NULL,
  "resultSnapshot" JSONB NOT NULL,
  "snapshotHash" CHAR(64) NOT NULL,
  "idempotencyKey" VARCHAR(120) NOT NULL,
  "resultTotal" INTEGER NOT NULL,
  "competitivenessTier" "CompetitivenessTier" NOT NULL,
  "rulesetVersion" VARCHAR(60) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- Indexes and uniqueness for idempotency and retrieval.
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "profiles_user_idempotency_unique" ON "Profile"("userId", "idempotencyKey");
CREATE INDEX "profiles_user_updated_index" ON "Profile"("userId", "updatedAt");

-- Foreign keys.
ALTER TABLE "Profile"
ADD CONSTRAINT "Profile_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
