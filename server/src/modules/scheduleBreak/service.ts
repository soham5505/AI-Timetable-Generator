import prisma from "../../lib/prisma";
import { BreakType } from "@prisma/client";

export interface CreateScheduleBreakInput {
  profileId: number;
  name: string;
  type?: BreakType;
  startTime: string;
  endTime: string;
  orderIndex: number;
}

export const createScheduleBreak = async (input: CreateScheduleBreakInput) => {
  return prisma.scheduleBreak.create({
    data: {
      profileId: Number(input.profileId),
      name: input.name.trim(),
      type: input.type ?? "LUNCH",
      startTime: input.startTime,
      endTime: input.endTime,
      orderIndex: Number(input.orderIndex),
    },
    include: { profile: true },
  });
};

export const getAllScheduleBreaks = async (profileId?: number) => {
  return prisma.scheduleBreak.findMany({
    where: profileId ? { profileId } : undefined,
    orderBy: [{ profileId: "asc" }, { orderIndex: "asc" }],
    include: { profile: true },
  });
};

export const getScheduleBreakById = async (id: number) => {
  return prisma.scheduleBreak.findUnique({
    where: { id },
    include: { profile: true },
  });
};

export const updateScheduleBreak = async (id: number, input: CreateScheduleBreakInput) => {
  return prisma.scheduleBreak.update({
    where: { id },
    data: {
      profileId: Number(input.profileId),
      name: input.name.trim(),
      type: input.type ?? "LUNCH",
      startTime: input.startTime,
      endTime: input.endTime,
      orderIndex: Number(input.orderIndex),
    },
    include: { profile: true },
  });
};

export const deleteScheduleBreak = async (id: number) => {
  return prisma.scheduleBreak.delete({ where: { id } });
};
