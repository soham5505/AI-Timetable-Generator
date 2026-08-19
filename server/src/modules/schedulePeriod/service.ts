import prisma from "../../lib/prisma";

export interface CreateSchedulePeriodInput {
  profileId: number;
  name: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  orderIndex: number;
  isActive?: boolean;
}

export const createSchedulePeriod = async (input: CreateSchedulePeriodInput) => {
  return prisma.schedulePeriod.create({
    data: {
      profileId: Number(input.profileId),
      name: input.name.trim(),
      periodNumber: Number(input.periodNumber),
      startTime: input.startTime,
      endTime: input.endTime,
      orderIndex: Number(input.orderIndex),
      isActive: input.isActive ?? true,
    },
    include: { profile: true },
  });
};

export const getAllSchedulePeriods = async (profileId?: number) => {
  return prisma.schedulePeriod.findMany({
    where: profileId ? { profileId } : undefined,
    orderBy: [{ profileId: "asc" }, { orderIndex: "asc" }],
    include: { profile: true },
  });
};

export const getSchedulePeriodById = async (id: number) => {
  return prisma.schedulePeriod.findUnique({
    where: { id },
    include: { profile: true },
  });
};

export const updateSchedulePeriod = async (id: number, input: CreateSchedulePeriodInput) => {
  return prisma.schedulePeriod.update({
    where: { id },
    data: {
      profileId: Number(input.profileId),
      name: input.name.trim(),
      periodNumber: Number(input.periodNumber),
      startTime: input.startTime,
      endTime: input.endTime,
      orderIndex: Number(input.orderIndex),
      isActive: input.isActive ?? true,
    },
    include: { profile: true },
  });
};

export const deleteSchedulePeriod = async (id: number) => {
  return prisma.schedulePeriod.delete({ where: { id } });
};
