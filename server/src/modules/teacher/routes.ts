import { Router } from "express";
import {
  createTeacherController,
  getAllTeachersController,
  getTeacherByIdController,
  updateTeacherController,
  deleteTeacherController,
} from "./controller";
import { validateId, validateTeacher } from "../../middleware/validation.middleware";

const router = Router();

// Get All Teachers
router.get("/", getAllTeachersController);

// Get Teacher by ID
router.get("/:id", validateId("teacher"), getTeacherByIdController);

// Create Teacher
router.post("/", validateTeacher, createTeacherController);

// Update Teacher
router.put("/:id", validateId("teacher"), validateTeacher, updateTeacherController);

// Delete Teacher
router.delete("/:id", validateId("teacher"), deleteTeacherController);

export default router;
