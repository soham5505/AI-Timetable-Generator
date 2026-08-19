-- Phase 7B-6: Add teacherId relation to TeachingRequirement
-- Extends: TeachingRequirement with nullable teacherId FK to Teacher

ALTER TABLE "TeachingRequirement"
  ADD COLUMN IF NOT EXISTS "teacherId" INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'TeachingRequirement_teacherId_fkey'
  ) THEN
    ALTER TABLE "TeachingRequirement"
      ADD CONSTRAINT "TeachingRequirement_teacherId_fkey"
        FOREIGN KEY ("teacherId") REFERENCES "Teacher"("id") ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "TeachingRequirement_teacherId_idx" ON "TeachingRequirement"("teacherId");
