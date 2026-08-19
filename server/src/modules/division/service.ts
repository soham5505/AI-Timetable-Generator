import prisma from "../../lib/prisma";

export const createDivision = async (
  name: string,
  enrollment: number,
  isActive: boolean,
  academicYearId: number,
  academicLevelId: number
) => {
  return prisma.division.create({
    data: { name, enrollment, isActive, academicYearId, academicLevelId },
    include: { academicYear: true, academicLevel: { include: { program: true } } },
  });
};

export const getAllDivisions = async () => {
  return prisma.division.findMany({
    orderBy: { name: "asc" },
    include: { academicYear: true, academicLevel: { include: { program: true } } },
  });
};

export const getDivisionById = async (id: number) => {
  return prisma.division.findUnique({
    where: { id },
    include: { academicYear: true, academicLevel: { include: { program: true } }, batches: true },
  });
};

export const updateDivision = async (
  id: number,
  name: string,
  enrollment: number,
  isActive: boolean,
  academicYearId: number,
  academicLevelId: number
) => {
  return prisma.division.update({
    where: { id },
    data: { name, enrollment, isActive, academicYearId, academicLevelId },
    include: { academicYear: true, academicLevel: { include: { program: true } } },
  });
};

export const deleteDivision = async (id: number) => {
  return prisma.division.delete({ where: { id } });
};
