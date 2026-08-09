import { Router } from "express";
import {
  createTeacherController,
  getAllTeachersController,
  getTeacherByIdController,
  updateTeacherController,
  deleteTeacherController,
} from "./controller";

const router = Router();

// Get All Teachers
router.get("/", getAllTeachersController);

// Get Teacher by ID
router.get("/:id", getTeacherByIdController);

// Create Teacher
router.post("/", createTeacherController);

// Update Teacher
router.put("/:id", updateTeacherController);

// Delete Teacher
router.delete("/:id", deleteTeacherController);

export default router;