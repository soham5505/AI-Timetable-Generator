import prisma from "../../lib/prisma";

// ---------------------------------------------------------------------------
// FacultyAvailability Service
//
// Availability rules are per-faculty and can be:
//   isAvailable = true              → explicit available declaration
//   isAvailable = false, isSoft = false → HARD unavailability (must not schedule)
//   isAvailable = false, isSoft = true  → SOFT preference (prefer not to schedule)
//
// timeSlotId:
//   null  → whole-day rule (e.g. "unavailable all Wednesday")
//   set   → specific time slot rule (e.g. "unavailable Mon 11:15-12:15")
//
// day is a plain string. It is NOT hardcoded as Mon-Fri or Mon-Sat.
// The UI passes whatever day names are defined by the college's time slot
// configuration. This service stores them as-is.
// ---------------------------------------------------------------------------

export interface AvailabilityInput {
  day: string;
  timeSlotId?: number | null;
  isAvailable: boolean;
  isSoft?: boolean;
  note?: string;
}

/** Get all availability rules for a teacher, ordered by day then timeSlot. */
export const getAvailabilityForTeacher = async (teacherId: number) => {
  return prisma.facultyAvailability.findMany({
    where: { teacherId },
    include: { timeSlot: true },
    orderBy: [{ day: "asc" }, { timeSlotId: "asc" }],
  });
};

/**
 * Upsert a single availability rule for a teacher.
 * Uses the unique constraint (teacherId, day, timeSlotId) for the where clause.
 */
export const upsertAvailability = async (
  teacherId: number,
  input: AvailabilityInput
) => {
  const { day, timeSlotId, isAvailable, isSoft, note } = input;
  const tId = timeSlotId ?? null;

  return prisma.facultyAvailability.upsert({
    where: {
      teacherId_day_timeSlotId: {
        teacherId,
        day,
        timeSlotId: tId as number, // Prisma upsert where requires the full unique fields
      },
    },
    update: { isAvailable, isSoft: isSoft ?? false, note: note ?? null },
    create: {
      teacherId,
      day,
      timeSlotId: tId,
      isAvailable,
      isSoft: isSoft ?? false,
      note: note ?? null,
    },
    include: { timeSlot: true },
  });
};

/**
 * Bulk upsert: replace all availability rules for a teacher.
 *
 * Atomically deletes all existing rules for the teacher and inserts the
 * full new set. This makes PUT semantics clean (send the whole grid state).
 */
export const bulkSetAvailability = async (
  teacherId: number,
  rules: AvailabilityInput[]
) => {
  await prisma.$transaction(async (tx) => {
    await tx.facultyAvailability.deleteMany({ where: { teacherId } });

    if (rules.length > 0) {
      await tx.facultyAvailability.createMany({
        data: rules.map((r) => ({
          teacherId,
          day: r.day,
          timeSlotId: r.timeSlotId ?? null,
          isAvailable: r.isAvailable,
          isSoft: r.isSoft ?? false,
          note: r.note ?? null,
        })),
        skipDuplicates: true,
      });
    }
  });

  return getAvailabilityForTeacher(teacherId);
};

/** Delete a single availability rule by its own ID. */
export const deleteAvailabilityRule = async (id: number) => {
  return prisma.facultyAvailability.delete({ where: { id } });
};

/** Delete all availability rules for a teacher (reset). */
export const clearAvailabilityForTeacher = async (teacherId: number) => {
  return prisma.facultyAvailability.deleteMany({ where: { teacherId } });
};
