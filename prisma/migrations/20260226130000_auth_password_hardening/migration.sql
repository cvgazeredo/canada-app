-- Add password hash storage for credential-based authentication.
ALTER TABLE "User"
ADD COLUMN "passwordHash" VARCHAR(255);
