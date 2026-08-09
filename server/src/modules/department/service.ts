import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const createDepartment = async (
  name: string,
  code: string
) => {
  const department = await prisma.department.create({
    data: {
      name,
      code,
    },
  });

  return department;
};

export const getAllDepartments = async () => {
  const departments = await prisma.department.findMany({
    orderBy: {
      id: "asc",
    },
  });

  return departments;
};

export const getDepartmentById = async (id: number) => {
  const department = await prisma.department.findUnique({
    where: {
      id,
    },
  });

  return department;
};

export const updateDepartment = async (
  id: number,
  name: string,
  code: string
) => {
  const department = await prisma.department.update({
    where: {
      id,
    },
    data: {
      name,
      code,
    },
  });

  return department;
};

export const deleteDepartment = async (id: number) => {
  const department = await prisma.department.delete({
    where: {
      id,
    },
  });

  return department;
};