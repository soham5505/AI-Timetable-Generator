import prisma from "../../lib/prisma";

export const createBuilding = async (
  name: string,
  code: string,
  description?: string,
  isActive: boolean = true
) => {
  return prisma.building.create({
    data: {
      name,
      code: code.toUpperCase(),
      description,
      isActive,
    },
    include: {
      zones: true,
      rooms: true,
    },
  });
};

export const getAllBuildings = async () => {
  return prisma.building.findMany({
    orderBy: { name: "asc" },
    include: {
      zones: { include: { department: true } },
      rooms: true,
    },
  });
};

export const getBuildingById = async (id: number) => {
  return prisma.building.findUnique({
    where: { id },
    include: {
      zones: { include: { department: true, rooms: true } },
      rooms: true,
    },
  });
};

export const updateBuilding = async (
  id: number,
  name: string,
  code: string,
  description?: string,
  isActive: boolean = true
) => {
  return prisma.building.update({
    where: { id },
    data: {
      name,
      code: code.toUpperCase(),
      description,
      isActive,
    },
    include: {
      zones: true,
      rooms: true,
    },
  });
};

export const deleteBuilding = async (id: number) => {
  return prisma.building.delete({ where: { id } });
};
