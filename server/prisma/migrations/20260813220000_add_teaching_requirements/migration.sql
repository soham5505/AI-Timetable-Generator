-- Phase 5: Subject & Teaching Requirements
-- Extends: Subject with description and isActive
-- Creates: TeachingRequirement and ResourceRequirement

-- 1. Extend Subject
ALTER TABLE "Subject"
  ADD COLUMN IF NOT EXISTS "description" TEXT,
  ADD COLUMN IF NOT EXISTS "isActive" BOOLEAN NOT NULL DEFAULT TRUE;

-- 2. Create TeachingRequirement
CREATE TABLE IF NOT EXISTS "TeachingRequirement" (
  "id"              SERIAL PRIMARY KEY,
  "subjectId"       INTEGER NOT NULL,
  "divisionId"      INTEGER NOT NULL,
  "sessionTypeId"   INTEGER NOT NULL,
  "sessionsPerWeek" INTEGER NOT NULL,
  "durationMinutes" INTEGER,
  "batchRequired"   BOOLEAN NOT NULL DEFAULT FALSE,
  "isActive"        BOOLEAN NOT NULL DEFAULT TRUE,
  "notes"           TEXT,
  "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "TeachingRequirement_subjectId_fkey"
    FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE,
  CONSTRAINT "TeachingRequirement_divisionId_fkey"
    FOREIGN KEY ("divisionId") REFERENCES "Division"("id") ON DELETE CASCADE,
  CONSTRAINT "TeachingRequirement_sessionTypeId_fkey"
    FOREIGN KEY ("sessionTypeId") REFERENCES "SessionType"("id") ON DELETE RESTRICT
);

CREATE UNIQUE INDEX IF NOT EXISTS "TeachingRequirement_subjectId_divisionId_sessionTypeId_key"
  ON "TeachingRequirement"("subjectId", "divisionId", "sessionTypeId");

CREATE INDEX IF NOT EXISTS "TeachingRequirement_subjectId_idx" ON "TeachingRequirement"("subjectId");
CREATE INDEX IF NOT EXISTS "TeachingRequirement_divisionId_idx" ON "TeachingRequirement"("divisionId");
CREATE INDEX IF NOT EXISTS "TeachingRequirement_sessionTypeId_idx" ON "TeachingRequirement"("sessionTypeId");

-- 3. Create ResourceRequirement
CREATE TABLE IF NOT EXISTS "ResourceRequirement" (
  "id"                    SERIAL PRIMARY KEY,
  "teachingRequirementId" INTEGER NOT NULL,
  "resourceType"          "ResourceType" NOT NULL,
  "minimumCapacity"       INTEGER,
  "requiredCapabilities"  TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "preferredCapabilities" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "notes"                 TEXT,
  "createdAt"             TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"             TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ResourceRequirement_teachingRequirementId_fkey"
    FOREIGN KEY ("teachingRequirementId") REFERENCES "TeachingRequirement"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "ResourceRequirement_teachingRequirementId_idx" ON "ResourceRequirement"("teachingRequirementId");
