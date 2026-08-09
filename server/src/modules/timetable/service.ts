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
    where: {
      semesterId,
      timeSlotId,
    },
  });

  if (semesterConflict) {
    throw new Error(
      "Semester already has a class scheduled in this time slot"
    );
  }

  // Check if the teacher is already teaching in this time slot
  const teacherConflict = await prisma.timetable.findFirst({
    where: {
      teacherId,
      timeSlotId,
    },
  });

  if (teacherConflict) {
    throw new Error(
      "Teacher is already assigned to another class in this time slot"
    );
  }

  // Check if the classroom is already occupied
  const classroomConflict = await prisma.timetable.findFirst({
    where: {
      classroomId,
      timeSlotId,
    },
  });

  if (classroomConflict) {
    throw new Error(
      "Classroom is already occupied in this time slot"
    );
  }

  // Create timetable if there are no conflicts
  const timetable = await prisma.timetable.create({
    data: {
      teacherId,
      subjectId,
      classroomId,
      semesterId,
      timeSlotId,
    },
  });

  return timetable;
};

export const getAllTimetables = async () => {
  const timetables = await prisma.timetable.findMany({
    orderBy: {
      id: "asc",
    },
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
    where: {
      id,
    },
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
    where: {
      id,
    },
    data: {
      teacherId,
      subjectId,
      classroomId,
      semesterId,
      timeSlotId,
    },
  });

  return timetable;
};

export const deleteTimetable = async (id: number) => {
  const timetable = await prisma.timetable.delete({
    where: {
      id,
    },
  });

  return timetable;
};