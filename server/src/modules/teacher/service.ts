import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const createTeacher = async (
  name: string,
  email: string,
  phone: string | undefined,
  designation: string | undefined,
  departmentId: number
) => {
  const teacher = await prisma.teacher.create({
    data: {
      name,
      email,
      phone,
      designation,
      departmentId,
    },
  });

  return teacher;
};

export const getAllTeachers = async () => {
  const teachers = await prisma.teacher.findMany({
    orderBy: {
      id: "asc",
    },
  });

  return teachers;
};

export const getTeacherById = async (id: number) => {
  const teacher = await prisma.teacher.findUnique({
    where: {
      id,
    },
  });

  return teacher;
};

export const updateTeacher = async (
  id: number,
  name: string,
  email: string,
  phone: string | undefined,
  designation: string | undefined,
  departmentId: number
) => {
  const teacher = await prisma.teacher.update({
    where: {
      id,
    },
    data: {
      name,
      email,
      phone,
      designation,
      departmentId,
    },
  });

  return teacher;
};

export const deleteTeacher = async (id: number) => {
  const teacher = await prisma.teacher.delete({
    where: {
      id,
    },
  });

  return teacher;
};