import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const createClassroom = async (
  name: string,
  building: string,
  capacity: number
) => {
  const classroom = await prisma.classroom.create({
    data: {
      name,
      building,
      capacity,
    },
  });

  return classroom;
};

export const getAllClassrooms = async () => {
  const classrooms = await prisma.classroom.findMany({
    orderBy: {
      id: "asc",
    },
  });

  return classrooms;
};

export const getClassroomById = async (id: number) => {
  const classroom = await prisma.classroom.findUnique({
    where: {
      id,
    },
  });

  return classroom;
};

export const updateClassroom = async (
  id: number,
  name: string,
  building: string,
  capacity: number
) => {
  const classroom = await prisma.classroom.update({
    where: {
      id,
    },
    data: {
      name,
      building,
      capacity,
    },
  });

  return classroom;
};

export const deleteClassroom = async (id: number) => {
  const classroom = await prisma.classroom.delete({
    where: {
      id,
    },
  });

  return classroom;
};