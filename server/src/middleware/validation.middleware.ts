import { NextFunction, Request, RequestHandler, Response } from "express";
import prisma from "../lib/prisma";

type Resource = "department" | "teacher" | "subject" | "classroom" | "semester" | "timeSlot" | "teachingAssignment" | "timetable" | "academicYear" | "program" | "academicLevel" | "division" | "batch" | "building" | "zone" | "facultyEligibility" | "facultyAvailability" | "facultyWorkload" | "scheduleProfile" | "schedulePeriod" | "scheduleBreak" | "sessionType" | "teachingRequirement" | "resourceRequirement" | "combinedClass";
const days = new Set(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);

function fail(res: Response, status: number, message: string, errors?: Record<string, string>) {
  return res.status(status).json({ success: false, message, ...(errors ? { errors } : {}) });
}

function bodyObject(req: Request, res: Response): Record<string, unknown> | null {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    fail(res, 400, "Request body must be a JSON object.");
    return null;
  }
  return req.body as Record<string, unknown>;
}

function requiredText(body: Record<string, unknown>, field: string, errors: Record<string, string>, max = 120) {
  const value = body[field];
  if (typeof value !== "string" || !value.trim()) errors[field] = `${field} is required.`;
  else if (value.trim().length > max) errors[field] = `${field} must be at most ${max} characters.`;
  else body[field] = value.trim();
}

function positiveInteger(body: Record<string, unknown>, field: string, errors: Record<string, string>, max = 100000) {
  const value = Number(body[field]);
  if (!Number.isInteger(value) || value < 1 || value > max) errors[field] = `${field} must be a whole number between 1 and ${max}.`;
  else body[field] = value;
}

async function exists(model: string, id: unknown) {
  return Boolean(await (prisma as any)[model].findUnique({ where: { id: Number(id) } }));
}

export const validateId = (resource: Resource): RequestHandler => async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return fail(res, 400, "id must be a positive integer.");
  const model = resource === "timeSlot" ? "timeSlot" : resource;
  if (!(await exists(model, id))) return fail(res, 404, `${resource} not found.`);
  req.params.id = String(id);
  next();
};

export const validateBuilding: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  requiredText(body, "code", errors, 20);
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  body.code = String(body.code).toUpperCase();
  const duplicate = await prisma.building.findFirst({
    where: { OR: [{ name: body.name as string }, { code: body.code as string }], ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) }
  });
  if (duplicate) return fail(res, 409, "A building with that name or code already exists.");
  next();
};

export const validateZone: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  positiveInteger(body, "buildingId", errors);
  if (body.departmentId !== undefined && body.departmentId !== null && body.departmentId !== "") {
    positiveInteger(body, "departmentId", errors);
  }
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (!(await exists("building", body.buildingId))) {
    return fail(res, 422, "Validation failed.", { buildingId: "buildingId does not reference an existing building." });
  }
  if (body.departmentId && !(await exists("department", body.departmentId))) {
    return fail(res, 422, "Validation failed.", { departmentId: "departmentId does not reference an existing department." });
  }
  const duplicate = await prisma.zone.findFirst({
    where: { buildingId: body.buildingId as number, name: body.name as string, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) }
  });
  if (duplicate) return fail(res, 409, "A zone with that name already exists in this building.");
  next();
};

export const validateDepartment: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors); requiredText(body, "code", errors, 20);
  if (typeof body.code === "string" && !/^[A-Za-z0-9_-]+$/.test(body.code)) errors.code = "code may contain only letters, numbers, hyphens, and underscores.";
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  body.code = String(body.code).toUpperCase();
  const duplicate = await prisma.department.findFirst({ where: { OR: [{ name: body.name as string }, { code: body.code as string }], ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) } });
  if (duplicate) return fail(res, 409, "A department with that name or code already exists.");
  next();
};

export const validateTeacher: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {}; requiredText(body, "name", errors); requiredText(body, "email", errors, 254); positiveInteger(body, "departmentId", errors);
  if (typeof body.email === "string" && !/^\S+@\S+\.\S+$/.test(body.email)) errors.email = "email must be valid.";
  for (const field of ["phone", "designation"]) if (body[field] !== undefined && body[field] !== null && typeof body[field] !== "string") errors[field] = `${field} must be text.`;
  // employeeId is optional; if provided, must be a non-empty string
  if (body.employeeId !== undefined && body.employeeId !== null && body.employeeId !== "") {
    if (typeof body.employeeId !== "string" || !body.employeeId.trim()) errors.employeeId = "employeeId must be a non-empty string.";
    else body.employeeId = body.employeeId.trim();
  } else {
    body.employeeId = undefined; // treat empty string as absent
  }
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (!(await exists("department", body.departmentId))) return fail(res, 422, "Validation failed.", { departmentId: "departmentId does not reference an existing department." });
  const duplicate = await prisma.teacher.findFirst({ where: { email: String(body.email).trim().toLowerCase(), ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) } });
  if (duplicate) return fail(res, 409, "A teacher with that email already exists.");
  // Check employeeId uniqueness if provided
  if (body.employeeId) {
    const dupEmpId = await prisma.teacher.findFirst({ where: { employeeId: body.employeeId as string, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) } });
    if (dupEmpId) return fail(res, 409, "A teacher with that employee ID already exists.");
  }
  body.email = String(body.email).trim().toLowerCase();
  next();
};

export const validateSubject: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {}; requiredText(body, "name", errors); requiredText(body, "code", errors, 30); positiveInteger(body, "credits", errors, 30); positiveInteger(body, "departmentId", errors);
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (!(await exists("department", body.departmentId))) return fail(res, 422, "Validation failed.", { departmentId: "departmentId does not reference an existing department." });
  body.code = String(body.code).trim().toUpperCase();
  const duplicate = await prisma.subject.findFirst({ where: { code: body.code as string, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) } });
  if (duplicate) return fail(res, 409, "A subject with that code already exists.");
  next();
};

export const validateClassroom: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  positiveInteger(body, "capacity", errors, 5000);
  if (body.buildingId !== undefined && body.buildingId !== null && body.buildingId !== "") {
    positiveInteger(body, "buildingId", errors);
  } else if (!body.building || typeof body.building !== "string" || !(body.building as string).trim()) {
    errors.building = "Either building or buildingId is required.";
  }
  if (body.zoneId !== undefined && body.zoneId !== null && body.zoneId !== "") {
    positiveInteger(body, "zoneId", errors);
  }
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  next();
};

export const validateSemester: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {}; requiredText(body, "name", errors); positiveInteger(body, "number", errors, 100);
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  const duplicate = await prisma.semester.findFirst({ where: { OR: [{ name: body.name as string }, { number: body.number as number }], ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) } });
  if (duplicate) return fail(res, 409, "A semester with that name or number already exists.");
  next();
};

export const validateTimeSlot: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {}; requiredText(body, "day", errors, 10); requiredText(body, "startTime", errors, 5); requiredText(body, "endTime", errors, 5);
  if (typeof body.day === "string") body.day = body.day[0].toUpperCase() + body.day.slice(1).toLowerCase();
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (typeof body.day === "string" && !days.has(body.day)) errors.day = "day must be a valid weekday name.";
  if (typeof body.startTime === "string" && !time.test(body.startTime)) errors.startTime = "startTime must use HH:MM 24-hour format.";
  if (typeof body.endTime === "string" && !time.test(body.endTime)) errors.endTime = "endTime must use HH:MM 24-hour format.";
  if (!errors.startTime && !errors.endTime && String(body.startTime) >= String(body.endTime)) errors.endTime = "endTime must be after startTime.";
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  const duplicate = await prisma.timeSlot.findFirst({ where: { day: body.day as string, startTime: body.startTime as string, endTime: body.endTime as string, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) } });
  if (duplicate) return fail(res, 409, "An identical time slot already exists.");
  next();
};

async function validateForeignKeys(body: Record<string, unknown>, fields: Array<[string, string]>, res: Response) {
  const errors: Record<string, string> = {};
  for (const [field, model] of fields) if (!(await exists(model, body[field]))) errors[field] = `${field} does not reference an existing ${model}.`;
  return Object.keys(errors).length ? fail(res, 422, "Validation failed.", errors) : null;
}

export const validateTeachingAssignment: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {}; positiveInteger(body, "teacherId", errors); positiveInteger(body, "subjectId", errors); positiveInteger(body, "semesterId", errors); positiveInteger(body, "periodsPerWeek", errors, 40);
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (await validateForeignKeys(body, [["teacherId", "teacher"], ["subjectId", "subject"], ["semesterId", "semester"]], res)) return;
  const duplicate = await prisma.teachingAssignment.findFirst({ where: { teacherId: body.teacherId as number, subjectId: body.subjectId as number, semesterId: body.semesterId as number, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) } });
  if (duplicate) return fail(res, 409, "This teacher, subject, and semester assignment already exists.");
  next();
};

export const validateTimetable: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {}; for (const key of ["teacherId", "subjectId", "classroomId", "semesterId", "timeSlotId"]) positiveInteger(body, key, errors);
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (await validateForeignKeys(body, [["teacherId", "teacher"], ["subjectId", "subject"], ["classroomId", "classroom"], ["semesterId", "semester"], ["timeSlotId", "timeSlot"]], res)) return;
  const where = { timeSlotId: body.timeSlotId as number, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) };
  const conflicts = await prisma.timetable.findMany({ where });
  if (conflicts.some((item: { teacherId: number; classroomId: number; semesterId: number }) => item.teacherId === body.teacherId || item.classroomId === body.classroomId || item.semesterId === body.semesterId)) return fail(res, 409, "The timetable entry conflicts with an existing teacher, classroom, or semester booking.");
  next();
};

export const validateMoveTimetable: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {}; positiveInteger(body, "timeSlotId", errors);
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (!(await exists("timeSlot", body.timeSlotId))) return fail(res, 422, "Validation failed.", { timeSlotId: "timeSlotId does not reference an existing time slot." });
  next();
};

export const validateAcademicYear: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  requiredText(body, "startDate", errors, 40);
  requiredText(body, "endDate", errors, 40);
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  const duplicate = await prisma.academicYear.findFirst({
    where: { name: body.name as string, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) }
  });
  if (duplicate) return fail(res, 409, "An academic year with that name already exists.");
  next();
};

export const validateProgram: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  requiredText(body, "code", errors, 20);
  if (body.departmentId !== undefined && body.departmentId !== null && body.departmentId !== "") {
    positiveInteger(body, "departmentId", errors);
  }
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (body.departmentId && !(await exists("department", body.departmentId))) {
    return fail(res, 422, "Validation failed.", { departmentId: "departmentId does not reference an existing department." });
  }
  body.code = String(body.code).toUpperCase();
  const duplicate = await prisma.program.findFirst({
    where: { code: body.code as string, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) }
  });
  if (duplicate) return fail(res, 409, "A program with that code already exists.");
  next();
};

export const validateAcademicLevel: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  positiveInteger(body, "orderIndex", errors, 20);
  positiveInteger(body, "programId", errors);
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (!(await exists("program", body.programId))) {
    return fail(res, 422, "Validation failed.", { programId: "programId does not reference an existing program." });
  }
  const duplicate = await prisma.academicLevel.findFirst({
    where: {
      programId: body.programId as number,
      orderIndex: body.orderIndex as number,
      ...(req.params.id ? { id: { not: Number(req.params.id) } } : {})
    }
  });
  if (duplicate) return fail(res, 409, "An academic level with that order index already exists for this program.");
  next();
};

export const validateDivision: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  positiveInteger(body, "academicYearId", errors);
  positiveInteger(body, "academicLevelId", errors);
  if (body.enrollment !== undefined) {
    const val = Number(body.enrollment);
    if (!Number.isInteger(val) || val < 0) errors.enrollment = "enrollment must be a non-negative integer.";
  }
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (await validateForeignKeys(body, [["academicYearId", "academicYear"], ["academicLevelId", "academicLevel"]], res)) return;
  const duplicate = await prisma.division.findFirst({
    where: {
      academicYearId: body.academicYearId as number,
      academicLevelId: body.academicLevelId as number,
      name: body.name as string,
      ...(req.params.id ? { id: { not: Number(req.params.id) } } : {})
    }
  });
  if (duplicate) return fail(res, 409, "A division with that name already exists for the selected academic year and level.");
  next();
};

export const validateBatch: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  positiveInteger(body, "divisionId", errors);
  if (body.enrollment !== undefined && body.enrollment !== null && body.enrollment !== "") {
    const val = Number(body.enrollment);
    if (!Number.isInteger(val) || val < 0) errors.enrollment = "enrollment must be a non-negative integer.";
  }
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (!(await exists("division", body.divisionId))) {
    return fail(res, 422, "Validation failed.", { divisionId: "divisionId does not reference an existing division." });
  }
  const duplicate = await prisma.batch.findFirst({
    where: {
      divisionId: body.divisionId as number,
      name: body.name as string,
      ...(req.params.id ? { id: { not: Number(req.params.id) } } : {})
    }
  });
  if (duplicate) return fail(res, 409, "A batch with that name already exists in this division.");
  next();
};

export const validateLogin: RequestHandler = (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {}; requiredText(body, "email", errors, 254); requiredText(body, "password", errors, 256);
  if (typeof body.email === "string" && !/^\S+@\S+\.\S+$/.test(body.email)) errors.email = "email must be valid.";
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  body.email = String(body.email).toLowerCase(); next();
};

export const validateRegistration: RequestHandler = (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {}; requiredText(body, "name", errors); requiredText(body, "email", errors, 254); requiredText(body, "password", errors, 256);
  if (typeof body.email === "string" && !/^\S+@\S+\.\S+$/.test(body.email)) errors.email = "email must be valid.";
  if (typeof body.password === "string" && body.password.length < 8) errors.password = "password must be at least 8 characters.";
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  body.email = String(body.email).toLowerCase(); next();
};

// ─────────────────────────────────────────────────────────────────────────────
// Phase 3 — Faculty Model Validators
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Validate a bulk eligibility set request.
 * Body must contain: { subjectIds: number[] }
 * Each subjectId must reference an existing Subject.
 */
export const validateFacultyEligibilityBulk: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const subjectIds = body.subjectIds;
  if (!Array.isArray(subjectIds)) return fail(res, 422, "Validation failed.", { subjectIds: "subjectIds must be an array." });
  const errors: Record<string, string> = {};
  for (let i = 0; i < subjectIds.length; i++) {
    const id = Number(subjectIds[i]);
    if (!Number.isInteger(id) || id < 1) { errors[`subjectIds[${i}]`] = "Each subjectId must be a positive integer."; }
  }
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  body.subjectIds = subjectIds.map(Number);
  next();
};

/**
 * Validate a single faculty availability rule.
 * Body must contain: { day: string, isAvailable: boolean }
 * Optional: { timeSlotId?: number, isSoft?: boolean, note?: string }
 */
export const validateFacultyAvailabilityRule: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "day", errors, 20);
  if (body.isAvailable === undefined || body.isAvailable === null) errors.isAvailable = "isAvailable is required.";
  if (body.timeSlotId !== undefined && body.timeSlotId !== null && body.timeSlotId !== "") {
    positiveInteger(body, "timeSlotId", errors);
  }
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (body.timeSlotId && !(await exists("timeSlot", body.timeSlotId))) {
    return fail(res, 422, "Validation failed.", { timeSlotId: "timeSlotId does not reference an existing time slot." });
  }
  next();
};

/**
 * Validate a bulk availability set request.
 * Body must contain: { rules: AvailabilityInput[] }
 */
export const validateFacultyAvailabilityBulk: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const rules = body.rules;
  if (!Array.isArray(rules)) return fail(res, 422, "Validation failed.", { rules: "rules must be an array." });
  for (let i = 0; i < rules.length; i++) {
    const r = rules[i];
    if (!r || typeof r !== "object") return fail(res, 422, "Validation failed.", { [`rules[${i}]`]: "Each rule must be an object." });
    if (typeof r.day !== "string" || !r.day.trim()) return fail(res, 422, "Validation failed.", { [`rules[${i}].day`]: "day is required." });
    if (r.isAvailable === undefined || r.isAvailable === null) return fail(res, 422, "Validation failed.", { [`rules[${i}].isAvailable`]: "isAvailable is required." });
  }
  next();
};

/**
 * Validate a faculty workload configuration.
 * All fields are optional but must be positive integers if provided.
 */
export const validateFacultyWorkload: RequestHandler = (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  for (const field of ["maxPeriodsPerWeek", "maxPeriodsPerDay", "maxConsecutivePeriods"]) {
    if (body[field] !== undefined && body[field] !== null && body[field] !== "") {
      const v = Number(body[field]);
      if (!Number.isInteger(v) || v < 1 || v > 500) errors[field] = `${field} must be a whole number between 1 and 500 if provided.`;
    }
  }
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  next();
};

// ─────────────────────────────────────────────────────────────────────────────
// Phase 4 — Time & Schedule Configuration Validators
// ─────────────────────────────────────────────────────────────────────────────

const timeFormat = /^([01]\d|2[0-3]):[0-5]\d$/;

export const validateScheduleProfile: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  requiredText(body, "startTime", errors, 5);
  requiredText(body, "endTime", errors, 5);

  if (typeof body.startTime === "string" && !timeFormat.test(body.startTime)) errors.startTime = "startTime must use HH:MM 24-hour format.";
  if (typeof body.endTime === "string" && !timeFormat.test(body.endTime)) errors.endTime = "endTime must use HH:MM 24-hour format.";
  if (!errors.startTime && !errors.endTime && String(body.startTime) >= String(body.endTime)) {
    errors.endTime = "endTime must be after startTime.";
  }

  if (body.workingDays !== undefined) {
    if (!Array.isArray(body.workingDays)) {
      errors.workingDays = "workingDays must be an array of day names.";
    } else {
      for (const d of body.workingDays) {
        if (typeof d !== "string" || !days.has(d)) {
          errors.workingDays = `Invalid day name '${d}'. Must be a standard day (e.g. Monday).`;
          break;
        }
      }
    }
  }

  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);

  const duplicate = await prisma.scheduleProfile.findFirst({
    where: { name: body.name as string, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) }
  });
  if (duplicate) return fail(res, 409, "A schedule profile with that name already exists.");

  next();
};

export const validateSchedulePeriod: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  positiveInteger(body, "profileId", errors);
  positiveInteger(body, "periodNumber", errors, 100);
  positiveInteger(body, "orderIndex", errors, 100);
  requiredText(body, "startTime", errors, 5);
  requiredText(body, "endTime", errors, 5);

  if (typeof body.startTime === "string" && !timeFormat.test(body.startTime)) errors.startTime = "startTime must use HH:MM 24-hour format.";
  if (typeof body.endTime === "string" && !timeFormat.test(body.endTime)) errors.endTime = "endTime must use HH:MM 24-hour format.";
  if (!errors.startTime && !errors.endTime && String(body.startTime) >= String(body.endTime)) {
    errors.endTime = "endTime must be after startTime.";
  }

  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);

  const profile = await prisma.scheduleProfile.findUnique({ where: { id: Number(body.profileId) } });
  if (!profile) return fail(res, 422, "Validation failed.", { profileId: "profileId does not reference an existing schedule profile." });

  // Period must fall within profile operating hours
  if (String(body.startTime) < profile.startTime || String(body.endTime) > profile.endTime) {
    return fail(res, 422, "Validation failed.", {
      startTime: `Period times (${body.startTime}–${body.endTime}) must fall within profile operating hours (${profile.startTime}–${profile.endTime}).`
    });
  }

  // Check periodNumber uniqueness within profile
  const dupNum = await prisma.schedulePeriod.findFirst({
    where: { profileId: Number(body.profileId), periodNumber: Number(body.periodNumber), ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) }
  });
  if (dupNum) return fail(res, 409, "A period with that period number already exists in this profile.");

  // Check orderIndex uniqueness within profile
  const dupOrd = await prisma.schedulePeriod.findFirst({
    where: { profileId: Number(body.profileId), orderIndex: Number(body.orderIndex), ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) }
  });
  if (dupOrd) return fail(res, 409, "A period with that order index already exists in this profile.");

  // Check period time overlap within profile
  const existingPeriods = await prisma.schedulePeriod.findMany({
    where: { profileId: Number(body.profileId), ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) }
  });

  const pStart = String(body.startTime);
  const pEnd = String(body.endTime);

  const overlapping = existingPeriods.find(p => {
    return (pStart < p.endTime && pEnd > p.startTime);
  });
  if (overlapping) {
    return fail(res, 422, "Validation failed.", {
      startTime: `Period time (${pStart}–${pEnd}) overlaps with existing ${overlapping.name} (${overlapping.startTime}–${overlapping.endTime}).`
    });
  }

  next();
};

export const validateScheduleBreak: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  positiveInteger(body, "profileId", errors);
  positiveInteger(body, "orderIndex", errors, 100);
  requiredText(body, "startTime", errors, 5);
  requiredText(body, "endTime", errors, 5);

  if (typeof body.startTime === "string" && !timeFormat.test(body.startTime)) errors.startTime = "startTime must use HH:MM 24-hour format.";
  if (typeof body.endTime === "string" && !timeFormat.test(body.endTime)) errors.endTime = "endTime must use HH:MM 24-hour format.";
  if (!errors.startTime && !errors.endTime && String(body.startTime) >= String(body.endTime)) {
    errors.endTime = "endTime must be after startTime.";
  }

  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);

  const profile = await prisma.scheduleProfile.findUnique({ where: { id: Number(body.profileId) } });
  if (!profile) return fail(res, 422, "Validation failed.", { profileId: "profileId does not reference an existing schedule profile." });

  // Break must fall within profile operating hours
  if (String(body.startTime) < profile.startTime || String(body.endTime) > profile.endTime) {
    return fail(res, 422, "Validation failed.", {
      startTime: `Break times (${body.startTime}–${body.endTime}) must fall within profile operating hours (${profile.startTime}–${profile.endTime}).`
    });
  }

  // Check break overlap within profile
  const existingBreaks = await prisma.scheduleBreak.findMany({
    where: { profileId: Number(body.profileId), ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) }
  });

  const bStart = String(body.startTime);
  const bEnd = String(body.endTime);

  const overlapping = existingBreaks.find(b => {
    return (bStart < b.endTime && bEnd > b.startTime);
  });
  if (overlapping) {
    return fail(res, 422, "Validation failed.", {
      startTime: `Break time (${bStart}–${bEnd}) overlaps with existing break '${overlapping.name}' (${overlapping.startTime}–${overlapping.endTime}).`
    });
  }

  next();
};

export const validateSessionType: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};
  requiredText(body, "name", errors);
  requiredText(body, "code", errors, 20);
  positiveInteger(body, "durationMinutes", errors, 1440);

  if (body.profileId !== undefined && body.profileId !== null && body.profileId !== "") {
    positiveInteger(body, "profileId", errors);
  }

  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);

  body.code = String(body.code).trim().toUpperCase();

  const duplicate = await prisma.sessionType.findFirst({
    where: { code: body.code as string, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) }
  });
  if (duplicate) return fail(res, 409, "A session type with that code already exists.");

  next();
};

export const validateTeachingRequirement: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};

  const hasDiv = body.divisionId !== undefined && body.divisionId !== null && body.divisionId !== "";
  const hasComb = body.combinedClassId !== undefined && body.combinedClassId !== null && body.combinedClassId !== "";

  if (hasDiv && hasComb) {
    return fail(res, 422, "Validation failed.", { target: "Cannot specify both divisionId and combinedClassId." });
  }
  if (!hasDiv && !hasComb) {
    return fail(res, 422, "Validation failed.", { target: "Must specify exactly one of divisionId or combinedClassId." });
  }

  positiveInteger(body, "subjectId", errors);
  positiveInteger(body, "sessionTypeId", errors);
  positiveInteger(body, "sessionsPerWeek", errors, 100);

  if (hasDiv) positiveInteger(body, "divisionId", errors);
  if (hasComb) positiveInteger(body, "combinedClassId", errors);

  if (body.durationMinutes !== undefined && body.durationMinutes !== null && body.durationMinutes !== "") {
    positiveInteger(body, "durationMinutes", errors, 1440);
  }

  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);

  // Validate subject & sessionType existence
  if (!(await exists("subject", body.subjectId))) {
    return fail(res, 422, "Validation failed.", { subjectId: "subjectId does not reference an existing subject." });
  }
  if (!(await exists("sessionType", body.sessionTypeId))) {
    return fail(res, 422, "Validation failed.", { sessionTypeId: "sessionTypeId does not reference an existing session type." });
  }

  if (hasDiv) {
    if (!(await exists("division", body.divisionId))) {
      return fail(res, 422, "Validation failed.", { divisionId: "divisionId does not reference an existing division." });
    }
  }

  if (hasComb) {
    const combinedClass = await prisma.combinedClass.findUnique({
      where: { id: Number(body.combinedClassId) },
      select: { id: true, subjectId: true }
    });
    if (!combinedClass) {
      return fail(res, 422, "Validation failed.", { combinedClassId: "combinedClassId does not reference an existing combined class." });
    }
    if (combinedClass.subjectId !== Number(body.subjectId)) {
      return fail(res, 422, "Validation failed.", {
        subjectId: `Teaching requirement subject (id ${body.subjectId}) must match CombinedClass subject (id ${combinedClass.subjectId}).`
      });
    }
  }

  const whereCondition: any = {
    subjectId: Number(body.subjectId),
    sessionTypeId: Number(body.sessionTypeId),
    ...(req.params.id ? { id: { not: Number(req.params.id) } } : {})
  };

  if (hasDiv) whereCondition.divisionId = Number(body.divisionId);
  if (hasComb) whereCondition.combinedClassId = Number(body.combinedClassId);

  const duplicate = await prisma.teachingRequirement.findFirst({ where: whereCondition });
  if (duplicate) return fail(res, 409, "A teaching requirement for this target, subject, and session type already exists.");

  next();
};

export const validateCombinedClass: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {};

  requiredText(body, "name", errors);
  requiredText(body, "code", errors, 20);
  positiveInteger(body, "subjectId", errors);

  const divisionIds = body.divisionIds;
  if (!Array.isArray(divisionIds)) {
    errors.divisionIds = "divisionIds must be an array of division IDs.";
  } else if (divisionIds.length < 2) {
    errors.divisionIds = "A CombinedClass must contain at least 2 participating divisions.";
  } else {
    const seen = new Set<number>();
    for (let i = 0; i < divisionIds.length; i++) {
      const dId = Number(divisionIds[i]);
      if (!Number.isInteger(dId) || dId < 1) {
        errors[`divisionIds[${i}]`] = "Each divisionId must be a positive integer.";
      } else if (seen.has(dId)) {
        errors.divisionIds = "Duplicate division IDs are not allowed in a CombinedClass.";
      } else {
        seen.add(dId);
      }
    }
  }

  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);

  if (!(await exists("subject", body.subjectId))) {
    return fail(res, 422, "Validation failed.", { subjectId: "subjectId does not reference an existing subject." });
  }

  const parsedDivIds = (divisionIds as any[]).map(Number);
  for (const dId of parsedDivIds) {
    if (!(await exists("division", dId))) {
      return fail(res, 422, "Validation failed.", { divisionIds: `Division ID ${dId} does not reference an existing division.` });
    }
  }

  body.code = String(body.code).trim().toUpperCase();
  body.divisionIds = parsedDivIds;

  const duplicate = await prisma.combinedClass.findFirst({
    where: { code: body.code as string, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) }
  });
  if (duplicate) return fail(res, 409, "A combined class with that code already exists.");

  next();
};



