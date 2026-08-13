import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const createTeachingAssignment = async (
  teacherId: number,
  subjectId: number,
  semesterId: number,
  periodsPerWeek: number,
  isLab: boolean = false
) => {
  const assignment = await prisma.teachingAssignment.create({
    data: {
      teacherId,
      subjectId,
      semesterId,
      periodsPerWeek,
      isLab,
    },
  });

  return assignment;
};

export const getAllTeachingAssignments = async () => {
  const assignments = await prisma.teachingAssignment.findMany({
    orderBy: {
      id: "asc",
    },
    include: {
      teacher: true,
      subject: true,
      semester: true,
    },
  });

  return assignments;
};

export const getTeachingAssignmentById = async (id: number) => {
  const assignment = await prisma.teachingAssignment.findUnique({
    where: {
      id,
    },
    include: {
      teacher: true,
      subject: true,
      semester: true,
    },
  });

  return assignment;
};

export const updateTeachingAssignment = async (
  id: number,
  teacherId: number,
  subjectId: number,
  semesterId: number,
  periodsPerWeek: number,
  isLab?: boolean
) => {
  const assignment = await prisma.teachingAssignment.update({
    where: {
      id,
    },
    data: {
      teacherId,
      subjectId,
      semesterId,
      periodsPerWeek,
      ...(isLab !== undefined && { isLab }),
    },
  });

  return assignment;
};

export const deleteTeachingAssignment = async (id: number) => {
  const assignment = await prisma.teachingAssignment.delete({
    where: {
      id,
    },
  });

  return assignment;
};