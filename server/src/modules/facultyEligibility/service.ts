import prisma from "../../lib/prisma";

// ---------------------------------------------------------------------------
// FacultyEligibility Service
//
// "Eligibility" is a CAPABILITY record — it records which subjects a faculty
// member CAN teach. It is separate from TeachingAssignment (which records the
// actual per-semester assignment that the scheduler uses).
//
// Cross-department teaching is explicitly supported: a faculty member in the
// Mechanical dept can be eligible for FE (First Year) subjects.
// ---------------------------------------------------------------------------

/**
 * Return all eligibility records for a given teacher, including subject and
 * the subject's department (so the UI can group by department).
 */
export const getEligibilitiesForTeacher = async (teacherId: number) => {
  return prisma.facultyEligibility.findMany({
    where: { teacherId },
    include: {
      subject: {
        include: { department: true },
      },
    },
    orderBy: { id: "asc" },
  });
};

/**
 * Atomically replace the complete set of eligible subjects for a teacher.
 *
 * This is a "set" operation — any existing eligibilities NOT in subjectIds
 * are removed, and any new ones in subjectIds are created.
 *
 * Returns the full updated list.
 */
export const setEligibilitiesForTeacher = async (
  teacherId: number,
  subjectIds: number[]
) => {
  await prisma.$transaction(async (tx) => {
    // Remove all existing eligibilities for this teacher
    await tx.facultyEligibility.deleteMany({ where: { teacherId } });

    // Insert the new set (skip if empty)
    if (subjectIds.length > 0) {
      await tx.facultyEligibility.createMany({
        data: subjectIds.map((subjectId) => ({ teacherId, subjectId })),
        skipDuplicates: true,
      });
    }
  });

  // Return the updated list
  return getEligibilitiesForTeacher(teacherId);
};

/**
 * Add a single eligibility record (idempotent — no error if already exists).
 */
export const addEligibility = async (teacherId: number, subjectId: number) => {
  return prisma.facultyEligibility.upsert({
    where: { teacherId_subjectId: { teacherId, subjectId } },
    update: {},
    create: { teacherId, subjectId },
    include: { subject: { include: { department: true } } },
  });
};

/**
 * Remove a single eligibility record.
 */
export const removeEligibility = async (teacherId: number, subjectId: number) => {
  return prisma.facultyEligibility.deleteMany({
    where: { teacherId, subjectId },
  });
};
