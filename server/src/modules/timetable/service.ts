import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const createTimetable = async (
  teacherId: number,
  subjectId: number,
  classroomId: number,
  semesterId: number,
  timeSlotId: number
) => {
  // Check if the semester already has a class in this time slot
  const semesterConflict = await prisma.timetable.findFirst({
    where: { semesterId, timeSlotId },
  });
  if (semesterConflict) {
    throw new Error("Semester already has a class scheduled in this time slot");
  }

  // Check if the teacher is already teaching in this time slot
  const teacherConflict = await prisma.timetable.findFirst({
    where: { teacherId, timeSlotId },
  });
  if (teacherConflict) {
    throw new Error("Teacher is already assigned to another class in this time slot");
  }

  // Check if the classroom is already occupied
  const classroomConflict = await prisma.timetable.findFirst({
    where: { classroomId, timeSlotId },
  });
  if (classroomConflict) {
    throw new Error("Classroom is already occupied in this time slot");
  }

  // Create timetable if there are no conflicts
  const timetable = await prisma.timetable.create({
    data: { teacherId, subjectId, classroomId, semesterId, timeSlotId },
  });
  return timetable;
};

export const getAllTimetables = async () => {
  const timetables = await prisma.timetable.findMany({
    orderBy: { id: "asc" },
    include: {
      teacher: true,
      subject: true,
      classroom: true,
      semester: true,
      timeSlot: true,
    },
  });
  return timetables;
};

export const getTimetableById = async (id: number) => {
  const timetable = await prisma.timetable.findUnique({
    where: { id },
    include: {
      teacher: true,
      subject: true,
      classroom: true,
      semester: true,
      timeSlot: true,
    },
  });
  return timetable;
};

export const updateTimetable = async (
  id: number,
  teacherId: number,
  subjectId: number,
  classroomId: number,
  semesterId: number,
  timeSlotId: number
) => {
  const timetable = await prisma.timetable.update({
    where: { id },
    data: { teacherId, subjectId, classroomId, semesterId, timeSlotId },
  });
  return timetable;
};

export const deleteTimetable = async (id: number) => {
  const timetable = await prisma.timetable.delete({
    where: { id },
  });
  return timetable;
};

// ============================================================================
// Phase 3: Controlled manual Move with structured validation & mock AI
// ============================================================================

export class ScheduleConflictError extends Error {
  public conflicts: any[];
  public mockAiExplanation: string;

  constructor(message: string, conflicts: any[], mockAiExplanation: string) {
    super(message);
    this.name = "ScheduleConflictError";
    this.conflicts = conflicts;
    this.mockAiExplanation = mockAiExplanation;
  }
}

export const moveTimetable = async (id: number, newTimeSlotId: number) => {
  // 1. Target time slot exists?
  const timeSlot = await prisma.timeSlot.findUnique({
    where: { id: newTimeSlotId },
  });

  if (!timeSlot) {
    throw new Error("Target time slot does not exist");
  }

  // 2. Fetch the timetable entry we are moving
  const targetEntry = await prisma.timetable.findUnique({
    where: { id },
    include: { teacher: true, classroom: true, semester: true, subject: true },
  });

  if (!targetEntry) {
    throw new Error("Timetable entry not found");
  }

  // 3. Find any conflicts at this new time slot (excluding itself)
  const conflictsAtNewSlot = await prisma.timetable.findMany({
    where: {
      timeSlotId: newTimeSlotId,
      id: { not: id }, // Don't conflict with itself
    },
    include: { teacher: true, classroom: true, semester: true, subject: true },
  });

  // 4. Determine structured conflicts
  const conflicts = [];
  let aiMockMsg = "";

  for (const existing of conflictsAtNewSlot) {
    if (existing.teacherId === targetEntry.teacherId) {
      conflicts.push({ type: "TEACHER", teacherId: existing.teacherId, teacherName: existing.teacher?.name });
      aiMockMsg = `Teacher ${existing.teacher?.name} is already teaching ${existing.subject?.name} at this time.`;
    }
    if (existing.classroomId === targetEntry.classroomId) {
      conflicts.push({ type: "CLASSROOM", classroomId: existing.classroomId, classroomName: existing.classroom?.name });
      aiMockMsg = `Classroom ${existing.classroom?.name} is already occupied by ${existing.subject?.name} at this time.`;
    }
    if (existing.semesterId === targetEntry.semesterId) {
      conflicts.push({ type: "SEMESTER", semesterId: existing.semesterId, semesterName: existing.semester?.name });
      aiMockMsg = `Semester ${existing.semester?.name} already has a ${existing.subject?.name} class scheduled at this time.`;
    }
  }

  // 5. If conflicts exist, reject the move
  if (conflicts.length > 0) {
    // If multiple conflicts, just use the first detected in the loop for the simple mock AI msg
    throw new ScheduleConflictError(
      "Cannot move class due to constraints",
      conflicts,
      aiMockMsg
    );
  }

  // 6. Valid move, save
  const updatedEntry = await prisma.timetable.update({
    where: { id },
    data: { timeSlotId: newTimeSlotId },
    include: { teacher: true, classroom: true, semester: true, subject: true, timeSlot: true },
  });

  return updatedEntry;
};