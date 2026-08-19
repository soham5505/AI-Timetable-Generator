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
import academicYearRoutes from "./modules/academicYear/routes";
import programRoutes from "./modules/program/routes";
import academicLevelRoutes from "./modules/academicLevel/routes";
import divisionRoutes from "./modules/division/routes";
import batchRoutes from "./modules/batch/routes";
import buildingRoutes from "./modules/building/routes";
import zoneRoutes from "./modules/zone/routes";
import facultyEligibilityRoutes from "./modules/facultyEligibility/routes";
import facultyAvailabilityRoutes from "./modules/facultyAvailability/routes";
import facultyWorkloadRoutes from "./modules/facultyWorkload/routes";
import scheduleProfileRoutes from "./modules/scheduleProfile/routes";
import schedulePeriodRoutes from "./modules/schedulePeriod/routes";
import scheduleBreakRoutes from "./modules/scheduleBreak/routes";
import sessionTypeRoutes from "./modules/sessionType/routes";
import teachingRequirementRoutes from "./modules/teachingRequirement/routes";
import combinedClassRoutes from "./modules/combinedClass/routes";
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

// Academic Structure (Phase 1)
app.use("/api/academic-years", authenticate, requireAdmin, academicYearRoutes);
app.use("/api/programs", authenticate, requireAdmin, programRoutes);
app.use("/api/academic-levels", authenticate, requireAdmin, academicLevelRoutes);
app.use("/api/divisions", authenticate, requireAdmin, divisionRoutes);
app.use("/api/batches", authenticate, requireAdmin, batchRoutes);

// Infrastructure (Phase 2)
app.use("/api/buildings", authenticate, requireAdmin, buildingRoutes);
app.use("/api/zones", authenticate, requireAdmin, zoneRoutes);

// Faculty Extensions (Phase 3)
app.use("/api/faculty-eligibility", authenticate, requireAdmin, facultyEligibilityRoutes);
app.use("/api/faculty-availability", authenticate, requireAdmin, facultyAvailabilityRoutes);
app.use("/api/faculty-workload", authenticate, requireAdmin, facultyWorkloadRoutes);

// Time & Schedule Configuration (Phase 4)
app.use("/api/schedule-profiles", authenticate, requireAdmin, scheduleProfileRoutes);
app.use("/api/schedule-periods", authenticate, requireAdmin, schedulePeriodRoutes);
app.use("/api/schedule-breaks", authenticate, requireAdmin, scheduleBreakRoutes);
app.use("/api/session-types", authenticate, requireAdmin, sessionTypeRoutes);

// Subject & Teaching Requirements (Phase 5)
app.use("/api/teaching-requirements", authenticate, requireAdmin, teachingRequirementRoutes);

// Batch Practicals & Combined Classes (Phase 6)
app.use("/api/combined-classes", authenticate, requireAdmin, combinedClassRoutes);

export default app;



