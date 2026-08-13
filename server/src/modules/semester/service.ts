import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const createSemester = async (
  name: string,
  number: number
) => {
  const semester = await prisma.semester.create({
    data: {
      name,
      number,
    },
  });

  return semester;
};

export const getAllSemesters = async () => {
  const semesters = await prisma.semester.findMany({
    orderBy: {
      id: "asc",
    },
  });

  return semesters;
};

export const getSemesterById = async (id: number) => {
  const semester = await prisma.semester.findUnique({
    where: {
      id,
    },
  });

  return semester;
};

export const updateSemester = async (
  id: number,
  name: string,
  number: number
) => {
  const semester = await prisma.semester.update({
    where: {
      id,
    },
    data: {
      name,
      number,
    },
  });

  return semester;
};

export const deleteSemester = async (id: number) => {
  const semester = await prisma.semester.delete({
    where: {
      id,
    },
  });

  return semester;
};