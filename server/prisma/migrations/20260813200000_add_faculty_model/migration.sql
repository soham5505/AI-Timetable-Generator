-- Phase 3: Faculty Model Extensions
-- Adds: employeeId, isActive, updatedAt to Teacher
-- Creates: FacultyEligibility, FacultyAvailability, FacultyWorkload
-- All changes are backward-compatible. No existing columns are dropped or altered.

-- ──────────────────────────────────────────────────────────────────────────────
-- 1. Extend the existing "Teacher" table
--    All new columns have safe defaults so existing rows are unaffected.
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE "Teacher"
  ADD COLUMN IF NOT EXISTS "employeeId" TEXT,
  ADD COLUMN IF NOT EXISTS "isActive"   BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS "updatedAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Unique constraint on employeeId (only when provided)
CREATE UNIQUE INDEX IF NOT EXISTS "Teacher_employeeId_key" ON "Teacher"("employeeId");

-- ──────────────────────────────────────────────────────────────────────────────
-- 2. Create FacultyEligibility
--    Capability record: "this teacher CAN teach this subject".
--    Cross-department teaching is explicitly supported.
-- ──────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "FacultyEligibility" (
  "id"        SERIAL PRIMARY KEY,
  "teacherId" INTEGER NOT NULL,
  "subjectId" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "FacultyEligibility_teacherId_fkey"
    FOREIGN KEY ("teacherId") REFERENCES "Teacher"("id") ON DELETE CASCADE,

  CONSTRAINT "FacultyEligibility_subjectId_fkey"
    FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE
);

-- Prevent duplicate eligibility pairs
CREATE UNIQUE INDEX IF NOT EXISTS "FacultyEligibility_teacherId_subjectId_key"
  ON "FacultyEligibility"("teacherId", "subjectId");

CREATE INDEX IF NOT EXISTS "FacultyEligibility_teacherId_idx"
  ON "FacultyEligibility"("teacherId");

CREATE INDEX IF NOT EXISTS "FacultyEligibility_subjectId_idx"
  ON "FacultyEligibility"("subjectId");

-- ──────────────────────────────────────────────────────────────────────────────
-- 3. Create FacultyAvailability
--    Structured availability rules per faculty.
--    day is a plain string (e.g. "Monday") — deliberately not an enum so that
--    future configurable college working-day definitions can pass any day name.
--    timeSlotId is nullable:
--      NULL  = whole-day rule  (e.g. "unavailable all Wednesday")
--      set   = specific slot rule (e.g. "unavailable Mon 11:15-12:15")
--    isAvailable=true  → explicit available declaration
--    isAvailable=false, isSoft=false → HARD constraint (must not schedule)
--    isAvailable=false, isSoft=true  → SOFT preference (prefer not to schedule)
-- ──────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "FacultyAvailability" (
  "id"          SERIAL PRIMARY KEY,
  "teacherId"   INTEGER NOT NULL,
  "day"         TEXT NOT NULL,
  "timeSlotId"  INTEGER,
  "isAvailable" BOOLEAN NOT NULL DEFAULT TRUE,
  "isSoft"      BOOLEAN NOT NULL DEFAULT FALSE,
  "note"        TEXT,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "FacultyAvailability_teacherId_fkey"
    FOREIGN KEY ("teacherId") REFERENCES "Teacher"("id") ON DELETE CASCADE,

  CONSTRAINT "FacultyAvailability_timeSlotId_fkey"
    FOREIGN KEY ("timeSlotId") REFERENCES "TimeSlot"("id") ON DELETE SET NULL
);

-- One rule per (teacher, day, timeSlot) — covers both whole-day and slot-level rules
CREATE UNIQUE INDEX IF NOT EXISTS "FacultyAvailability_teacherId_day_timeSlotId_key"
  ON "FacultyAvailability"("teacherId", "day", "timeSlotId");

CREATE INDEX IF NOT EXISTS "FacultyAvailability_teacherId_idx"
  ON "FacultyAvailability"("teacherId");

CREATE INDEX IF NOT EXISTS "FacultyAvailability_timeSlotId_idx"
  ON "FacultyAvailability"("timeSlotId");

-- ──────────────────────────────────────────────────────────────────────────────
-- 4. Create FacultyWorkload
--    Optional per-faculty workload limit overrides.
--    A missing row means no faculty-specific limits have been configured.
--    All limit fields are nullable (null = no limit set for that dimension).
--    College-wide scheduling policy defaults will be added in a future phase.
-- ──────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "FacultyWorkload" (
  "id"                    SERIAL PRIMARY KEY,
  "teacherId"             INTEGER NOT NULL UNIQUE,
  "maxPeriodsPerWeek"     INTEGER,
  "maxPeriodsPerDay"      INTEGER,
  "maxConsecutivePeriods" INTEGER,
  "notes"                 TEXT,
  "createdAt"             TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"             TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "FacultyWorkload_teacherId_fkey"
    FOREIGN KEY ("teacherId") REFERENCES "Teacher"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "FacultyWorkload_teacherId_idx"
  ON "FacultyWorkload"("teacherId");
