import { NextFunction, Request, RequestHandler, Response } from "express";
import prisma from "../lib/prisma";

type Resource = "department" | "teacher" | "subject" | "classroom" | "semester" | "timeSlot" | "teachingAssignment" | "timetable";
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
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (!(await exists("department", body.departmentId))) return fail(res, 422, "Validation failed.", { departmentId: "departmentId does not reference an existing department." });
  const duplicate = await prisma.teacher.findFirst({ where: { email: String(body.email).trim().toLowerCase(), ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) } });
  if (duplicate) return fail(res, 409, "A teacher with that email already exists.");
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
  const errors: Record<string, string> = {}; requiredText(body, "name", errors); requiredText(body, "building", errors); positiveInteger(body, "capacity", errors, 5000);
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  const duplicate = await prisma.classroom.findFirst({ where: { name: body.name as string, building: body.building as string, ...(req.params.id ? { id: { not: Number(req.params.id) } } : {}) } });
  if (duplicate) return fail(res, 409, "A classroom with that name and building already exists.");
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
  if (conflicts.some(item => item.teacherId === body.teacherId || item.classroomId === body.classroomId || item.semesterId === body.semesterId)) return fail(res, 409, "The timetable entry conflicts with an existing teacher, classroom, or semester booking.");
  next();
};

export const validateMoveTimetable: RequestHandler = async (req, res, next) => {
  const body = bodyObject(req, res); if (!body) return;
  const errors: Record<string, string> = {}; positiveInteger(body, "timeSlotId", errors);
  if (Object.keys(errors).length) return fail(res, 422, "Validation failed.", errors);
  if (!(await exists("timeSlot", body.timeSlotId))) return fail(res, 422, "Validation failed.", { timeSlotId: "timeSlotId does not reference an existing time slot." });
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
