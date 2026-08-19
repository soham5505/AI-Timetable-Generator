import prisma from "../../lib/prisma";

export interface CreateCombinedClassInput {
  name: string;
  code: string;
  subjectId: number;
  divisionIds: number[];
}

export interface UpdateCombinedClassInput {
  name?: string;
  code?: string;
  subjectId?: number;
  divisionIds?: number[];
}

const includeRelations = {
  subject: {
    select: { id: true, name: true, code: true, credits: true, departmentId: true, department: { select: { id: true, name: true, code: true } } }
  },
  divisions: {
    select: {
      id: true,
      name: true,
      enrollment: true,
      academicYear: { select: { id: true, name: true } },
      academicLevel: {
        select: {
          id: true,
          name: true,
          program: { select: { id: true, name: true, code: true } }
        }
      }
    }
  },
  teachingRequirements: {
    include: {
      sessionType: { select: { id: true, name: true, code: true, durationMinutes: true } },
      resourceRequirements: true
    }
  }
};

export async function listCombinedClasses() {
  return prisma.combinedClass.findMany({
    include: includeRelations,
    orderBy: { code: "asc" }
  });
}

export async function getCombinedClassById(id: number) {
  return prisma.combinedClass.findUnique({
    where: { id },
    include: includeRelations
  });
}

export async function createCombinedClass(data: CreateCombinedClassInput) {
  return prisma.combinedClass.create({
    data: {
      name: data.name,
      code: data.code,
      subjectId: data.subjectId,
      divisions: {
        connect: data.divisionIds.map(id => ({ id }))
      }
    },
    include: includeRelations
  });
}

export async function updateCombinedClass(id: number, data: UpdateCombinedClassInput) {
  if (data.subjectId !== undefined) {
    const reqs = await prisma.teachingRequirement.findMany({
      where: { combinedClassId: id }
    });
    const mismatch = reqs.find(r => r.subjectId !== data.subjectId);
    if (mismatch) {
      throw new Error(`Cannot change CombinedClass subjectId because existing TeachingRequirement #${mismatch.id} uses a different subject.`);
    }
  }

  return prisma.combinedClass.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.code !== undefined ? { code: data.code } : {}),
      ...(data.subjectId !== undefined ? { subjectId: data.subjectId } : {}),
      ...(data.divisionIds !== undefined ? {
        divisions: {
          set: data.divisionIds.map(id => ({ id }))
        }
      } : {})
    },
    include: includeRelations
  });
}

export async function deleteCombinedClass(id: number) {
  return prisma.combinedClass.delete({
    where: { id }
  });
}
