import prisma from "../../lib/prisma";

export interface CreateScheduleProfileInput {
  name: string;
  description?: string;
  workingDays?: string[];
  startTime: string;
  endTime: string;
  isActive?: boolean;
}

const profileInclude = {
  periods: { orderBy: { orderIndex: "asc" as const } },
  breaks: { orderBy: { orderIndex: "asc" as const } },
  sessionTypes: { orderBy: { id: "asc" as const } },
} as const;

export const createScheduleProfile = async (input: CreateScheduleProfileInput) => {
  return prisma.scheduleProfile.create({
    data: {
      name: input.name.trim(),
      description: input.description?.trim() || null,
      workingDays: input.workingDays ?? ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      startTime: input.startTime,
      endTime: input.endTime,
      isActive: input.isActive ?? true,
    },
    include: profileInclude,
  });
};

export const getAllScheduleProfiles = async () => {
  return prisma.scheduleProfile.findMany({
    orderBy: { id: "asc" },
    include: profileInclude,
  });
};

export const getScheduleProfileById = async (id: number) => {
  return prisma.scheduleProfile.findUnique({
    where: { id },
    include: profileInclude,
  });
};

export const updateScheduleProfile = async (id: number, input: CreateScheduleProfileInput) => {
  return prisma.scheduleProfile.update({
    where: { id },
    data: {
      name: input.name.trim(),
      description: input.description?.trim() || null,
      ...(input.workingDays && { workingDays: input.workingDays }),
      startTime: input.startTime,
      endTime: input.endTime,
      isActive: input.isActive ?? true,
    },
    include: profileInclude,
  });
};

export const deleteScheduleProfile = async (id: number) => {
  return prisma.scheduleProfile.delete({ where: { id } });
};
