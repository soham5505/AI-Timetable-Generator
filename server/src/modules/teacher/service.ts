import prisma from "../../lib/prisma";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CreateTeacherInput {
  name: string;
  email: string;
  phone?: string;
  designation?: string;
  departmentId: number;
  /** Optional staff / employee number */
  employeeId?: string;
  isActive?: boolean;
}

export interface UpdateTeacherInput extends CreateTeacherInput {
  id: number;
}

// ---------------------------------------------------------------------------
// Full include shape used for reads — includes Phase 3 relations.
// Backward compatibility: the raw Teacher row fields (id, name, email, phone,
// designation, departmentId, createdAt) are all still present on every response.
// ---------------------------------------------------------------------------
const teacherInclude = {
  department: true,
  eligibilities: {
    include: {
      subject: {
        include: { department: true },
      },
    },
    orderBy: { id: "asc" as const },
  },
  workload: true,
} as const;

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------

export const createTeacher = async (input: CreateTeacherInput) => {
  return prisma.teacher.create({
    data: {
      name: input.name,
      email: input.email.trim().toLowerCase(),
      phone: input.phone,
      designation: input.designation,
      departmentId: Number(input.departmentId),
      employeeId: input.employeeId?.trim() || undefined,
      isActive: input.isActive ?? true,
    },
    include: teacherInclude,
  });
};

export const getAllTeachers = async () => {
  return prisma.teacher.findMany({
    orderBy: { id: "asc" },
    include: teacherInclude,
  });
};

export const getTeacherById = async (id: number) => {
  return prisma.teacher.findUnique({
    where: { id },
    include: teacherInclude,
  });
};

export const updateTeacher = async (id: number, input: CreateTeacherInput) => {
  return prisma.teacher.update({
    where: { id },
    data: {
      name: input.name,
      email: input.email.trim().toLowerCase(),
      phone: input.phone,
      designation: input.designation,
      departmentId: Number(input.departmentId),
      employeeId: input.employeeId?.trim() || null,
      isActive: input.isActive ?? true,
    },
    include: teacherInclude,
  });
};

export const deleteTeacher = async (id: number) => {
  return prisma.teacher.delete({ where: { id } });
};