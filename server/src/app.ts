import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./auth/auth.routes";
import departmentRoutes from "./modules/department/routes";
import subjectRoutes from "./modules/subject/routes";
import classroomRoutes from "./modules/classroom/routes";
import semesterRoutes from "./modules/semester/routes";
import timeSlotRoutes from "./modules/timeslot/routes";
import teachingAssignmentRoutes from "./modules/teachingAssignment/routes";
import teacherRoutes from "./modules/teacher/routes";
import timetableRoutes from "./modules/timetable/routes";
import generateRoutes from "./modules/generate/routes";
import { authenticate, requireAdmin } from "./middleware/auth.middleware";

dotenv.config();

const app = express();

// Middleware
const allowedOrigins = (process.env.CLIENT_ORIGIN ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Root Route
app.get("/", (req, res) => {
  res.json({
    message: "AI Timetable Generator API is running",
  });
});

// Authentication
app.use("/api/auth", authRoutes);

// Teacher
app.use("/api/teachers", authenticate, requireAdmin, teacherRoutes);

// Department
app.use("/api/departments", authenticate, requireAdmin, departmentRoutes);

// Subject
app.use("/api/subjects", authenticate, requireAdmin, subjectRoutes);

// Classroom
app.use("/api/classrooms", authenticate, requireAdmin, classroomRoutes);

// Semester
app.use("/api/semesters", authenticate, requireAdmin, semesterRoutes);

// TimeSlot
app.use("/api/timeslots", authenticate, requireAdmin, timeSlotRoutes);

// Teaching Assignment
app.use(
  "/api/teaching-assignments",
  authenticate,
  requireAdmin,
  teachingAssignmentRoutes
);

// Timetable
app.use("/api/timetables", authenticate, requireAdmin, timetableRoutes);

// Generate (calls Python scheduler, then bulk-inserts)
app.use("/api/generate", authenticate, requireAdmin, generateRoutes);

export default app;
