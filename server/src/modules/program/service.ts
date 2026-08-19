import prisma from "../../lib/prisma";

export const createProgram = async (
  name: string,
  code: string,
  departmentId?: number
) => {
  return prisma.program.create({
    data: { name, code: code.toUpperCase(), departmentId: departmentId ?? null },
    include: { department: true },
  });
};

export const getAllPrograms = async () => {
  return prisma.program.findMany({
    orderBy: { name: "asc" },
    include: { department: true },
  });
};

export const getProgramById = async (id: number) => {
  return prisma.program.findUnique({
    where: { id },
    include: { department: true, levels: { orderBy: { orderIndex: "asc" } } },
  });
};

export const updateProgram = async (
  id: number,
  name: string,
  code: string,
  departmentId?: number
) => {
  return prisma.program.update({
    where: { id },
    data: { name, code: code.toUpperCase(), departmentId: departmentId ?? null },
    include: { department: true },
  });
};

export const deleteProgram = async (id: number) => {
  return prisma.program.delete({ where: { id } });
};
