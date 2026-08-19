import prisma from "../../lib/prisma";

export const createZone = async (
  name: string,
  buildingId: number,
  code?: string,
  description?: string,
  departmentId?: number,
  isActive: boolean = true
) => {
  return prisma.zone.create({
    data: {
      name,
      buildingId,
      code: code ? code.toUpperCase() : undefined,
      description,
      departmentId: departmentId ? Number(departmentId) : undefined,
      isActive,
    },
    include: {
      building: true,
      department: true,
      rooms: true,
    },
  });
};

export const getAllZones = async () => {
  return prisma.zone.findMany({
    orderBy: { name: "asc" },
    include: {
      building: true,
      department: true,
      rooms: true,
    },
  });
};

export const getZoneById = async (id: number) => {
  return prisma.zone.findUnique({
    where: { id },
    include: {
      building: true,
      department: true,
      rooms: true,
    },
  });
};

export const updateZone = async (
  id: number,
  name: string,
  buildingId: number,
  code?: string,
  description?: string,
  departmentId?: number,
  isActive: boolean = true
) => {
  return prisma.zone.update({
    where: { id },
    data: {
      name,
      buildingId,
      code: code ? code.toUpperCase() : undefined,
      description,
      departmentId: departmentId ? Number(departmentId) : null,
      isActive,
    },
    include: {
      building: true,
      department: true,
      rooms: true,
    },
  });
};

export const deleteZone = async (id: number) => {
  return prisma.zone.delete({ where: { id } });
};
