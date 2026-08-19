import prisma from "../../lib/prisma";

export const createAcademicYear = async (
  name: string,
  startDate: Date,
  endDate: Date,
  isActive: boolean
) => {
  // If isActive is being set to true, deactivate all others first
  if (isActive) {
    await prisma.academicYear.updateMany({ data: { isActive: false } });
  }
  return prisma.academicYear.create({
    data: { name, startDate, endDate, isActive },
  });
};

export const getAllAcademicYears = async () => {
  return prisma.academicYear.findMany({
    orderBy: { name: "asc" },
  });
};

export const getAcademicYearById = async (id: number) => {
  return prisma.academicYear.findUnique({ where: { id } });
};

export const updateAcademicYear = async (
  id: number,
  name: string,
  startDate: Date,
  endDate: Date,
  isActive: boolean
) => {
  if (isActive) {
    await prisma.academicYear.updateMany({
      where: { id: { not: id } },
      data: { isActive: false },
    });
  }
  return prisma.academicYear.update({
    where: { id },
    data: { name, startDate, endDate, isActive },
  });
};

export const deleteAcademicYear = async (id: number) => {
  return prisma.academicYear.delete({ where: { id } });
};
