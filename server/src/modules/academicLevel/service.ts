import prisma from "../../lib/prisma";

export const createAcademicLevel = async (
  name: string,
  orderIndex: number,
  programId: number
) => {
  return prisma.academicLevel.create({
    data: { name, orderIndex, programId },
    include: { program: true },
  });
};

export const getAllAcademicLevels = async () => {
  return prisma.academicLevel.findMany({
    orderBy: [{ programId: "asc" }, { orderIndex: "asc" }],
    include: { program: true },
  });
};

export const getAcademicLevelById = async (id: number) => {
  return prisma.academicLevel.findUnique({
    where: { id },
    include: { program: true, divisions: true },
  });
};

export const updateAcademicLevel = async (
  id: number,
  name: string,
  orderIndex: number,
  programId: number
) => {
  return prisma.academicLevel.update({
    where: { id },
    data: { name, orderIndex, programId },
    include: { program: true },
  });
};

export const deleteAcademicLevel = async (id: number) => {
  return prisma.academicLevel.delete({ where: { id } });
};
