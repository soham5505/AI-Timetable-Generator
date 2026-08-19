import { ResourceType } from "@prisma/client";
import prisma from "../../lib/prisma";

export interface ResourceRequirementInput {
  resourceType: ResourceType;
  minimumCapacity?: number | null;
  requiredCapabilities?: string[];
  preferredCapabilities?: string[];
  notes?: string | null;
}

export interface CreateTeachingRequirementInput {
  subjectId: number;
  divisionId?: number | null;
  combinedClassId?: number | null;
  sessionTypeId: number;
  sessionsPerWeek: number;
  durationMinutes?: number | null;
  batchRequired?: boolean;
  isActive?: boolean;
  teacherId?: number | null;
  notes?: string | null;
  resourceRequirement?: ResourceRequirementInput | null;
}

export interface UpdateTeachingRequirementInput {
  subjectId?: number;
  divisionId?: number | null;
  combinedClassId?: number | null;
  sessionTypeId?: number;
  sessionsPerWeek?: number;
  durationMinutes?: number | null;
  batchRequired?: boolean;
  isActive?: boolean;
  teacherId?: number | null;
  notes?: string | null;
  resourceRequirement?: ResourceRequirementInput | null;
}

const includeRelations = {
  subject: {
    select: { id: true, name: true, code: true, credits: true, departmentId: true, department: { select: { id: true, name: true, code: true } } }
  },
  teacher: {
    select: { id: true, name: true, email: true, employeeId: true, designation: true, departmentId: true }
  },
  division: {
    select: {
      id: true,
      name: true,
      enrollment: true,
      isActive: true,
      academicYear: { select: { id: true, name: true } },
      academicLevel: {
        select: {
          id: true,
          name: true,
          program: { select: { id: true, name: true, code: true } }
        }
      },
      batches: {
        where: { isActive: true },
        select: { id: true, name: true, enrollment: true, isActive: true }
      }
    }
  },
  combinedClass: {
    select: {
      id: true,
      name: true,
      code: true,
      subjectId: true,
      subject: { select: { id: true, name: true, code: true } },
      divisions: {
        select: {
          id: true,
          name: true,
          enrollment: true,
          academicYear: { select: { id: true, name: true } },
          academicLevel: {
            select: {
              id: true, name: true,
              program: { select: { id: true, name: true, code: true } }
            }
          }
        }
      }
    }
  },
  sessionType: {
    select: { id: true, name: true, code: true, durationMinutes: true }
  },
  resourceRequirements: true
};

export async function listTeachingRequirements(filters?: {
  subjectId?: number;
  divisionId?: number;
  combinedClassId?: number;
  sessionTypeId?: number;
  teacherId?: number;
}) {
  const where: any = {};
  if (filters?.subjectId) where.subjectId = filters.subjectId;
  if (filters?.divisionId) where.divisionId = filters.divisionId;
  if (filters?.combinedClassId) where.combinedClassId = filters.combinedClassId;
  if (filters?.sessionTypeId) where.sessionTypeId = filters.sessionTypeId;
  if (filters?.teacherId) where.teacherId = filters.teacherId;

  return prisma.teachingRequirement.findMany({
    where,
    include: includeRelations,
    orderBy: [
      { subject: { code: 'asc' } },
    ]
  });
}

export async function getTeachingRequirementById(id: number) {
  return prisma.teachingRequirement.findUnique({
    where: { id },
    include: includeRelations
  });
}

export async function createTeachingRequirement(data: CreateTeachingRequirementInput) {
  const { resourceRequirement, ...reqData } = data;

  return prisma.$transaction(async (tx) => {
    const requirement = await tx.teachingRequirement.create({
      data: {
        subjectId: reqData.subjectId,
        divisionId: reqData.divisionId !== undefined ? reqData.divisionId : null,
        combinedClassId: reqData.combinedClassId !== undefined ? reqData.combinedClassId : null,
        sessionTypeId: reqData.sessionTypeId,
        sessionsPerWeek: reqData.sessionsPerWeek,
        durationMinutes: reqData.durationMinutes !== undefined ? reqData.durationMinutes : null,
        batchRequired: reqData.batchRequired ?? false,
        isActive: reqData.isActive ?? true,
        teacherId: reqData.teacherId !== undefined ? reqData.teacherId : null,
        notes: reqData.notes !== undefined ? reqData.notes : null
      }
    });

    if (resourceRequirement) {
      await tx.resourceRequirement.create({
        data: {
          teachingRequirementId: requirement.id,
          resourceType: resourceRequirement.resourceType || "CLASSROOM",
          minimumCapacity: resourceRequirement.minimumCapacity ?? null,
          requiredCapabilities: resourceRequirement.requiredCapabilities ?? [],
          preferredCapabilities: resourceRequirement.preferredCapabilities ?? [],
          notes: resourceRequirement.notes ?? null
        }
      });
    }

    return tx.teachingRequirement.findUnique({
      where: { id: requirement.id },
      include: includeRelations
    });
  });
}

export async function updateTeachingRequirement(id: number, data: UpdateTeachingRequirementInput) {
  const { resourceRequirement, ...reqData } = data;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.teachingRequirement.findUnique({ where: { id } });
    if (!existing) return null;

    const requirement = await tx.teachingRequirement.update({
      where: { id },
      data: {
        ...(reqData.subjectId !== undefined ? { subjectId: reqData.subjectId } : {}),
        ...(reqData.divisionId !== undefined ? { divisionId: { set: reqData.divisionId } } : {}),
        ...(reqData.combinedClassId !== undefined ? { combinedClassId: { set: reqData.combinedClassId } } : {}),
        ...(reqData.sessionTypeId !== undefined ? { sessionTypeId: reqData.sessionTypeId } : {}),
        ...(reqData.sessionsPerWeek !== undefined ? { sessionsPerWeek: reqData.sessionsPerWeek } : {}),
        ...(reqData.durationMinutes !== undefined ? { durationMinutes: { set: reqData.durationMinutes } } : {}),
        ...(reqData.batchRequired !== undefined ? { batchRequired: reqData.batchRequired } : {}),
        ...(reqData.isActive !== undefined ? { isActive: reqData.isActive } : {}),
        ...(reqData.teacherId !== undefined ? { teacherId: { set: reqData.teacherId } } : {}),
        ...(reqData.notes !== undefined ? { notes: { set: reqData.notes } } : {})
      }
    });

    if (resourceRequirement !== undefined) {
      await tx.resourceRequirement.deleteMany({ where: { teachingRequirementId: id } });
      if (resourceRequirement) {
        await tx.resourceRequirement.create({
          data: {
            teachingRequirementId: id,
            resourceType: resourceRequirement.resourceType || "CLASSROOM",
            minimumCapacity: resourceRequirement.minimumCapacity ?? null,
            requiredCapabilities: resourceRequirement.requiredCapabilities ?? [],
            preferredCapabilities: resourceRequirement.preferredCapabilities ?? [],
            notes: resourceRequirement.notes ?? null
          }
        });
      }
    }

    return tx.teachingRequirement.findUnique({
      where: { id },
      include: includeRelations
    });
  });
}

export async function deleteTeachingRequirement(id: number) {
  return prisma.teachingRequirement.delete({ where: { id } });
}
