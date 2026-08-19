import prisma from "../../lib/prisma";

export interface SubjectInput {
  name: string;
  code: string;
  credits: number;
  departmentId: number;
  description?: string | null;
  isActive?: boolean;
}

export const createSubject = async (data: SubjectInput) => {
  const subject = await prisma.subject.create({
    data: {
      name: data.name,
      code: data.code,
      credits: data.credits,
      departmentId: data.departmentId,
      description: data.description ?? null,
      isActive: data.isActive ?? true,
    },
    include: {
      department: { select: { id: true, name: true, code: true } }
    }
  });

  return subject;
};

export const getAllSubjects = async (includeInactive = false) => {
  const subjects = await prisma.subject.findMany({
    where: includeInactive ? {} : { isActive: true },
    include: {
      department: { select: { id: true, name: true, code: true } },
      teachingRequirements: {
        include: {
          sessionType: { select: { id: true, name: true, code: true } },
          division: { select: { id: true, name: true } },
          resourceRequirements: true
        }
      }
    },
    orderBy: {
      id: "asc",
    },
  });

  return subjects;
};

export const getSubjectById = async (id: number) => {
  const subject = await prisma.subject.findUnique({
    where: { id },
    include: {
      department: { select: { id: true, name: true, code: true } },
      teachingRequirements: {
        include: {
          sessionType: { select: { id: true, name: true, code: true } },
          division: { select: { id: true, name: true } },
          resourceRequirements: true
        }
      }
    }
  });

  return subject;
};

export const updateSubject = async (id: number, data: Partial<SubjectInput>) => {
  const subject = await prisma.subject.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.code !== undefined ? { code: data.code } : {}),
      ...(data.credits !== undefined ? { credits: data.credits } : {}),
      ...(data.departmentId !== undefined ? { departmentId: data.departmentId } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
    include: {
      department: { select: { id: true, name: true, code: true } }
    }
  });

  return subject;
};

export const deleteSubject = async (id: number) => {
  const subject = await prisma.subject.delete({
    where: { id },
  });

  return subject;
};