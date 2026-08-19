import prisma from "../../lib/prisma";

// ---------------------------------------------------------------------------
// FacultyWorkload Service
//
// Stores optional per-faculty workload limits. A missing row means no
// faculty-specific configuration has been set for that teacher.
//
// All three limit fields are nullable — null means "no limit configured for
// this dimension". This is not the same as "no limit at all"; the future
// college-wide scheduling policy phase will define institution defaults.
//
// The admin UI may pre-fill suggested values as a UX convenience, but those
// values are NOT enforced defaults at the data layer.
// ---------------------------------------------------------------------------

export interface WorkloadInput {
  maxPeriodsPerWeek?: number | null;
  maxPeriodsPerDay?: number | null;
  maxConsecutivePeriods?: number | null;
  notes?: string | null;
}

/** Get the workload configuration for a teacher, or null if not set. */
export const getWorkloadForTeacher = async (teacherId: number) => {
  return prisma.facultyWorkload.findUnique({
    where: { teacherId },
  });
};

/**
 * Upsert the workload configuration for a teacher.
 * Creates a new record if one doesn't exist; updates if it does.
 */
export const upsertWorkload = async (
  teacherId: number,
  input: WorkloadInput
) => {
  const data = {
    maxPeriodsPerWeek: input.maxPeriodsPerWeek ?? null,
    maxPeriodsPerDay: input.maxPeriodsPerDay ?? null,
    maxConsecutivePeriods: input.maxConsecutivePeriods ?? null,
    notes: input.notes ?? null,
  };

  return prisma.facultyWorkload.upsert({
    where: { teacherId },
    update: data,
    create: { teacherId, ...data },
  });
};

/** Delete the workload configuration for a teacher (resets to "not configured"). */
export const deleteWorkload = async (teacherId: number) => {
  return prisma.facultyWorkload.deleteMany({ where: { teacherId } });
};
