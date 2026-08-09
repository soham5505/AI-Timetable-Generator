import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const createTimeSlot = async (
  day: string,
  startTime: string,
  endTime: string
) => {
  const timeSlot = await prisma.timeSlot.create({
    data: {
      day,
      startTime,
      endTime,
    },
  });

  return timeSlot;
};

export const getAllTimeSlots = async () => {
  const timeSlots = await prisma.timeSlot.findMany({
    orderBy: {
      id: "asc",
    },
  });

  return timeSlots;
};

export const getTimeSlotById = async (id: number) => {
  const timeSlot = await prisma.timeSlot.findUnique({
    where: {
      id,
    },
  });

  return timeSlot;
};

export const updateTimeSlot = async (
  id: number,
  day: string,
  startTime: string,
  endTime: string
) => {
  const timeSlot = await prisma.timeSlot.update({
    where: {
      id,
    },
    data: {
      day,
      startTime,
      endTime,
    },
  });

  return timeSlot;
};

export const deleteTimeSlot = async (id: number) => {
  const timeSlot = await prisma.timeSlot.delete({
    where: {
      id,
    },
  });

  return timeSlot;
};