import prisma from "../../lib/prisma";

export const createBatch = async (
  name: string,
  divisionId: number,
  enrollment?: number,
  isActive: boolean = true
) => {
  return prisma.batch.create({
    data: {
      name,
      divisionId,
      enrollment: enrollment !== undefined && enrollment !== null ? Number(enrollment) : null,
      isActive,
    },
    include: { division: { include: { academicLevel: { include: { program: true } } } } },
  });
};

export const getAllBatches = async () => {
  return prisma.batch.findMany({
    orderBy: { name: "asc" },
    include: { division: { include: { academicLevel: { include: { program: true } } } } },
  });
};

export const getBatchById = async (id: number) => {
  return prisma.batch.findUnique({
    where: { id },
    include: { division: { include: { academicLevel: { include: { program: true } } } } },
  });
};

export const updateBatch = async (
  id: number,
  name: string,
  divisionId: number,
  enrollment?: number,
  isActive: boolean = true
) => {
  return prisma.batch.update({
    where: { id },
    data: {
      name,
      divisionId,
      enrollment: enrollment !== undefined && enrollment !== null ? Number(enrollment) : null,
      isActive,
    },
    include: { division: { include: { academicLevel: { include: { program: true } } } } },
  });
};

export const deleteBatch = async (id: number) => {
  return prisma.batch.delete({ where: { id } });
};
