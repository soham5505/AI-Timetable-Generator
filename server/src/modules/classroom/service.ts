import prisma from "../../lib/prisma";
import { ResourceType } from "@prisma/client";

export interface CreateClassroomInput {
  name: string;
  building?: string;
  buildingId?: number;
  zoneId?: number;
  capacity: number;
  isLabRoom?: boolean;
  type?: ResourceType;
  isActive?: boolean;
  capabilities?: string[];
  posX?: number;
  posY?: number;
  preferredProgramIds?: number[];
  allowedProgramIds?: number[];
  restrictedProgramIds?: number[];
}

export const createClassroom = async (input: CreateClassroomInput) => {
  const isLab = input.isLabRoom ?? (input.type === "LAB" || input.type === "WORKSHOP");

  // Fetch building name if buildingId is provided and building string isn't
  let buildingName = input.building ?? "";
  if (input.buildingId && !buildingName) {
    const b = await prisma.building.findUnique({ where: { id: input.buildingId } });
    if (b) buildingName = b.name;
  }

  return prisma.classroom.create({
    data: {
      name: input.name,
      building: buildingName,
      buildingId: input.buildingId ? Number(input.buildingId) : undefined,
      zoneId: input.zoneId ? Number(input.zoneId) : undefined,
      capacity: Number(input.capacity),
      isLabRoom: isLab,
      type: input.type ?? (isLab ? "LAB" : "CLASSROOM"),
      isActive: input.isActive ?? true,
      capabilities: input.capabilities ?? [],
      posX: input.posX !== undefined && input.posX !== null ? Number(input.posX) : undefined,
      posY: input.posY !== undefined && input.posY !== null ? Number(input.posY) : undefined,
      ...(input.preferredProgramIds?.length && {
        preferredPrograms: { connect: input.preferredProgramIds.map((id) => ({ id: Number(id) })) },
      }),
      ...(input.allowedProgramIds?.length && {
        allowedPrograms: { connect: input.allowedProgramIds.map((id) => ({ id: Number(id) })) },
      }),
      ...(input.restrictedProgramIds?.length && {
        restrictedPrograms: { connect: input.restrictedProgramIds.map((id) => ({ id: Number(id) })) },
      }),
    },
    include: {
      buildingRef: true,
      zone: true,
      preferredPrograms: true,
      allowedPrograms: true,
      restrictedPrograms: true,
    },
  });
};

export const getAllClassrooms = async () => {
  return prisma.classroom.findMany({
    orderBy: { id: "asc" },
    include: {
      buildingRef: true,
      zone: { include: { department: true } },
      preferredPrograms: true,
      allowedPrograms: true,
      restrictedPrograms: true,
    },
  });
};

export const getClassroomById = async (id: number) => {
  return prisma.classroom.findUnique({
    where: { id },
    include: {
      buildingRef: true,
      zone: { include: { department: true } },
      preferredPrograms: true,
      allowedPrograms: true,
      restrictedPrograms: true,
    },
  });
};

export const updateClassroom = async (id: number, input: CreateClassroomInput) => {
  const isLab = input.isLabRoom ?? (input.type === "LAB" || input.type === "WORKSHOP");

  let buildingName = input.building ?? "";
  if (input.buildingId && !buildingName) {
    const b = await prisma.building.findUnique({ where: { id: input.buildingId } });
    if (b) buildingName = b.name;
  }

  return prisma.classroom.update({
    where: { id },
    data: {
      name: input.name,
      building: buildingName,
      buildingId: input.buildingId ? Number(input.buildingId) : null,
      zoneId: input.zoneId ? Number(input.zoneId) : null,
      capacity: Number(input.capacity),
      isLabRoom: isLab,
      type: input.type ?? (isLab ? "LAB" : "CLASSROOM"),
      isActive: input.isActive ?? true,
      capabilities: input.capabilities ?? [],
      posX: input.posX !== undefined && input.posX !== null ? Number(input.posX) : null,
      posY: input.posY !== undefined && input.posY !== null ? Number(input.posY) : null,
      preferredPrograms: {
        set: input.preferredProgramIds ? input.preferredProgramIds.map((pid) => ({ id: Number(pid) })) : [],
      },
      allowedPrograms: {
        set: input.allowedProgramIds ? input.allowedProgramIds.map((pid) => ({ id: Number(pid) })) : [],
      },
      restrictedPrograms: {
        set: input.restrictedProgramIds ? input.restrictedProgramIds.map((pid) => ({ id: Number(pid) })) : [],
      },
    },
    include: {
      buildingRef: true,
      zone: true,
      preferredPrograms: true,
      allowedPrograms: true,
      restrictedPrograms: true,
    },
  });
};

export const deleteClassroom = async (id: number) => {
  return prisma.classroom.delete({ where: { id } });
};