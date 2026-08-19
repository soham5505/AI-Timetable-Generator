-- Phase 6: Batch Practicals & Combined Classes (ILOC)
-- Creates: CombinedClass, _CombinedClassDivisions
-- Extends: TeachingRequirement with nullable divisionId, combinedClassId, target CHECK constraint, and partial unique indexes
-- Extends: Timetable with batchId, combinedClassId, and drops legacy semesterId+timeSlotId constraint

-- 1. Create CombinedClass
CREATE TABLE IF NOT EXISTS "CombinedClass" (
  "id"          SERIAL PRIMARY KEY,
  "name"        TEXT NOT NULL,
  "code"        TEXT NOT NULL UNIQUE,
  "subjectId"   INTEGER NOT NULL,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "CombinedClass_subjectId_fkey"
    FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS "CombinedClass_subjectId_idx" ON "CombinedClass"("subjectId");

-- 2. Create M:N Join Table _CombinedClassDivisions
CREATE TABLE IF NOT EXISTS "_CombinedClassDivisions" (
  "A" INTEGER NOT NULL,
  "B" INTEGER NOT NULL,

  CONSTRAINT "_CombinedClassDivisions_A_fkey" FOREIGN KEY ("A") REFERENCES "CombinedClass"("id") ON DELETE CASCADE,
  CONSTRAINT "_CombinedClassDivisions_B_fkey" FOREIGN KEY ("B") REFERENCES "Division"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "_CombinedClassDivisions_AB_unique" ON "_CombinedClassDivisions"("A", "B");
CREATE INDEX IF NOT EXISTS "_CombinedClassDivisions_B_index" ON "_CombinedClassDivisions"("B");

-- 3. Extend TeachingRequirement
ALTER TABLE "TeachingRequirement"
  ALTER COLUMN "divisionId" DROP NOT NULL;

ALTER TABLE "TeachingRequirement"
  ADD COLUMN IF NOT EXISTS "combinedClassId" INTEGER;

ALTER TABLE "TeachingRequirement"
  ADD CONSTRAINT "TeachingRequirement_combinedClassId_fkey"
    FOREIGN KEY ("combinedClassId") REFERENCES "CombinedClass"("id") ON DELETE CASCADE;

-- Drop legacy non-nullable unique index if exists
ALTER TABLE "TeachingRequirement"
  DROP CONSTRAINT IF EXISTS "TeachingRequirement_subjectId_divisionId_sessionTypeId_key";
DROP INDEX IF EXISTS "TeachingRequirement_subjectId_divisionId_sessionTypeId_key";

-- Create Partial Unique Index for Division requirements
CREATE UNIQUE INDEX IF NOT EXISTS "TeachingRequirement_subjectId_divisionId_sessionTypeId_key"
  ON "TeachingRequirement"("subjectId", "divisionId", "sessionTypeId")
  WHERE "divisionId" IS NOT NULL;

-- Create Partial Unique Index for Combined Class requirements
CREATE UNIQUE INDEX IF NOT EXISTS "TeachingRequirement_subjectId_combinedClassId_sessionTypeId_key"
  ON "TeachingRequirement"("subjectId", "combinedClassId", "sessionTypeId")
  WHERE "combinedClassId" IS NOT NULL;

-- Target Exclusivity CHECK Constraint
ALTER TABLE "TeachingRequirement"
  ADD CONSTRAINT "chk_teaching_requirement_target"
  CHECK (
    ("divisionId" IS NOT NULL AND "combinedClassId" IS NULL)
    OR
    ("divisionId" IS NULL AND "combinedClassId" IS NOT NULL)
  );

CREATE INDEX IF NOT EXISTS "TeachingRequirement_combinedClassId_idx" ON "TeachingRequirement"("combinedClassId");

-- 4. Extend Timetable
ALTER TABLE "Timetable"
  ADD COLUMN IF NOT EXISTS "batchId" INTEGER,
  ADD COLUMN IF NOT EXISTS "combinedClassId" INTEGER;

ALTER TABLE "Timetable"
  ADD CONSTRAINT "Timetable_batchId_fkey"
    FOREIGN KEY ("batchId") REFERENCES "Batch"("id") ON DELETE SET NULL;

ALTER TABLE "Timetable"
  ADD CONSTRAINT "Timetable_combinedClassId_fkey"
    FOREIGN KEY ("combinedClassId") REFERENCES "CombinedClass"("id") ON DELETE SET NULL;

-- Drop legacy semesterId + timeSlotId unique constraint to support multi-division & batch practical scheduling
ALTER TABLE "Timetable"
  DROP CONSTRAINT IF EXISTS "Timetable_semesterId_timeSlotId_key";
DROP INDEX IF EXISTS "Timetable_semesterId_timeSlotId_key";

CREATE INDEX IF NOT EXISTS "Timetable_batchId_idx" ON "Timetable"("batchId");
CREATE INDEX IF NOT EXISTS "Timetable_combinedClassId_idx" ON "Timetable"("combinedClassId");
