-- Phase 4: Time & Schedule Configuration
-- Creates: BreakType enum, ScheduleProfile, SchedulePeriod, ScheduleBreak, SessionType
-- Extends: TimeSlot with optional profileId, periodId
-- Extends: AcademicYear, Program, AcademicLevel, Division, Batch with optional scheduleProfileId

-- 1. Create BreakType Enum
CREATE TYPE "BreakType" AS ENUM ('LUNCH', 'SHORT_BREAK', 'OTHER');

-- 2. Create ScheduleProfile
CREATE TABLE IF NOT EXISTS "ScheduleProfile" (
  "id"          SERIAL PRIMARY KEY,
  "name"        TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "workingDays" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "startTime"   TEXT NOT NULL,
  "endTime"     TEXT NOT NULL,
  "isActive"    BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Create SchedulePeriod
CREATE TABLE IF NOT EXISTS "SchedulePeriod" (
  "id"           SERIAL PRIMARY KEY,
  "profileId"    INTEGER NOT NULL,
  "name"         TEXT NOT NULL,
  "periodNumber" INTEGER NOT NULL,
  "startTime"    TEXT NOT NULL,
  "endTime"      TEXT NOT NULL,
  "orderIndex"   INTEGER NOT NULL,
  "isActive"     BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "SchedulePeriod_profileId_fkey"
    FOREIGN KEY ("profileId") REFERENCES "ScheduleProfile"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "SchedulePeriod_profileId_periodNumber_key"
  ON "SchedulePeriod"("profileId", "periodNumber");

CREATE UNIQUE INDEX IF NOT EXISTS "SchedulePeriod_profileId_orderIndex_key"
  ON "SchedulePeriod"("profileId", "orderIndex");

CREATE INDEX IF NOT EXISTS "SchedulePeriod_profileId_idx"
  ON "SchedulePeriod"("profileId");

-- 4. Create ScheduleBreak
CREATE TABLE IF NOT EXISTS "ScheduleBreak" (
  "id"         SERIAL PRIMARY KEY,
  "profileId"  INTEGER NOT NULL,
  "name"       TEXT NOT NULL,
  "type"       "BreakType" NOT NULL DEFAULT 'LUNCH',
  "startTime"  TEXT NOT NULL,
  "endTime"    TEXT NOT NULL,
  "orderIndex" INTEGER NOT NULL,
  "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ScheduleBreak_profileId_fkey"
    FOREIGN KEY ("profileId") REFERENCES "ScheduleProfile"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "ScheduleBreak_profileId_idx"
  ON "ScheduleBreak"("profileId");

-- 5. Create SessionType
CREATE TABLE IF NOT EXISTS "SessionType" (
  "id"              SERIAL PRIMARY KEY,
  "name"            TEXT NOT NULL,
  "code"            TEXT NOT NULL UNIQUE,
  "durationMinutes" INTEGER NOT NULL,
  "description"     TEXT,
  "profileId"       INTEGER,
  "isActive"        BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "SessionType_profileId_fkey"
    FOREIGN KEY ("profileId") REFERENCES "ScheduleProfile"("id") ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS "SessionType_profileId_idx"
  ON "SessionType"("profileId");

-- 6. Extend TimeSlot (Additive, non-breaking)
ALTER TABLE "TimeSlot"
  ADD COLUMN IF NOT EXISTS "profileId" INTEGER,
  ADD COLUMN IF NOT EXISTS "periodId"  INTEGER;

ALTER TABLE "TimeSlot"
  ADD CONSTRAINT "TimeSlot_profileId_fkey"
    FOREIGN KEY ("profileId") REFERENCES "ScheduleProfile"("id") ON DELETE SET NULL;

ALTER TABLE "TimeSlot"
  ADD CONSTRAINT "TimeSlot_periodId_fkey"
    FOREIGN KEY ("periodId") REFERENCES "SchedulePeriod"("id") ON DELETE SET NULL;

-- 7. Extend Academic Entities for future profile assignment foundation
ALTER TABLE "AcademicYear"  ADD COLUMN IF NOT EXISTS "scheduleProfileId" INTEGER;
ALTER TABLE "Program"       ADD COLUMN IF NOT EXISTS "scheduleProfileId" INTEGER;
ALTER TABLE "AcademicLevel" ADD COLUMN IF NOT EXISTS "scheduleProfileId" INTEGER;
ALTER TABLE "Division"      ADD COLUMN IF NOT EXISTS "scheduleProfileId" INTEGER;
ALTER TABLE "Batch"         ADD COLUMN IF NOT EXISTS "scheduleProfileId" INTEGER;

ALTER TABLE "AcademicYear"  ADD CONSTRAINT "AcademicYear_scheduleProfileId_fkey"  FOREIGN KEY ("scheduleProfileId") REFERENCES "ScheduleProfile"("id") ON DELETE SET NULL;
ALTER TABLE "Program"       ADD CONSTRAINT "Program_scheduleProfileId_fkey"       FOREIGN KEY ("scheduleProfileId") REFERENCES "ScheduleProfile"("id") ON DELETE SET NULL;
ALTER TABLE "AcademicLevel" ADD CONSTRAINT "AcademicLevel_scheduleProfileId_fkey" FOREIGN KEY ("scheduleProfileId") REFERENCES "ScheduleProfile"("id") ON DELETE SET NULL;
ALTER TABLE "Division"      ADD CONSTRAINT "Division_scheduleProfileId_fkey"      FOREIGN KEY ("scheduleProfileId") REFERENCES "ScheduleProfile"("id") ON DELETE SET NULL;
ALTER TABLE "Batch"         ADD CONSTRAINT "Batch_scheduleProfileId_fkey"         FOREIGN KEY ("scheduleProfileId") REFERENCES "ScheduleProfile"("id") ON DELETE SET NULL;
