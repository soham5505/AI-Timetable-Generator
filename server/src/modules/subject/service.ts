import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const createSubject = async (
  name: string,
  code: string,
  credits: number,
  departmentId: number
) => {
  const subject = await prisma.subject.create({
    data: {
      name,
      code,
      credits,
      departmentId,
    },
  });

  return subject;
};

export const getAllSubjects = async () => {
  const subjects = await prisma.subject.findMany({
    orderBy: {
      id: "asc",
    },
  });

  return subjects;
};

export const getSubjectById = async (id: number) => {
  const subject = await prisma.subject.findUnique({
    where: {
      id,
    },
  });

  return subject;
};

export const updateSubject = async (
  id: number,
  name: string,
  code: string,
  credits: number,
  departmentId: number
) => {
  const subject = await prisma.subject.update({
    where: {
      id,
    },
    data: {
      name,
      code,
      credits,
      departmentId,
    },
  });

  return subject;
};

export const deleteSubject = async (id: number) => {
  const subject = await prisma.subject.delete({
    where: {
      id,
    },
  });

  return subject;
};