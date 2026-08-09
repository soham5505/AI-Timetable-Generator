import express from "express";
import cors from "cors";

import authRoutes from "./auth/auth.routes";
import departmentRoutes from "./modules/department/routes";
import subjectRoutes from "./modules/subject/routes";
import classroomRoutes from "./modules/classroom/routes";
import semesterRoutes from "./modules/semester/routes";
import timeSlotRoutes from "./modules/timeslot/routes";
import teachingAssignmentRoutes from "./modules/teachingAssignment/routes";
import teacherRoutes from "./modules/teacher/routes";
import timetableRoutes from "./modules/timetable/routes";

const app = express();

// Middleware
app.use(cors());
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
app.use("/api/teachers", teacherRoutes);

// Department
app.use("/api/departments", departmentRoutes);

// Subject
app.use("/api/subjects", subjectRoutes);

// Classroom
app.use("/api/classrooms", classroomRoutes);

// Semester
app.use("/api/semesters", semesterRoutes);

// TimeSlot
app.use("/api/timeslots", timeSlotRoutes);

// Teaching Assignment
app.use(
  "/api/teaching-assignments",
  teachingAssignmentRoutes
);

// Timetable
app.use("/api/timetables", timetableRoutes);

export default app;