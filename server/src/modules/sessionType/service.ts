import prisma from "../../lib/prisma";

export interface CreateSessionTypeInput {
  name: string;
  code: string;
  durationMinutes: number;
  description?: string;
  profileId?: number;
  isActive?: boolean;
}

export const createSessionType = async (input: CreateSessionTypeInput) => {
  return prisma.sessionType.create({
    data: {
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      durationMinutes: Number(input.durationMinutes),
      description: input.description?.trim() || null,
      profileId: input.profileId ? Number(input.profileId) : null,
      isActive: input.isActive ?? true,
    },
    include: { profile: true },
  });
};

export const getAllSessionTypes = async () => {
  return prisma.sessionType.findMany({
    orderBy: { id: "asc" },
    include: { profile: true },
  });
};

export const getSessionTypeById = async (id: number) => {
  return prisma.sessionType.findUnique({
    where: { id },
    include: { profile: true },
  });
};

export const updateSessionType = async (id: number, input: CreateSessionTypeInput) => {
  return prisma.sessionType.update({
    where: { id },
    data: {
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      durationMinutes: Number(input.durationMinutes),
      description: input.description?.trim() || null,
      profileId: input.profileId ? Number(input.profileId) : null,
      isActive: input.isActive ?? true,
    },
    include: { profile: true },
  });
};

export const deleteSessionType = async (id: number) => {
  return prisma.sessionType.delete({ where: { id } });
};
