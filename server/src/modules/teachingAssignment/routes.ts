import { Router } from "express";
import {
  createTeachingAssignmentController,
  getAllTeachingAssignmentsController,
  getTeachingAssignmentByIdController,
  updateTeachingAssignmentController,
  deleteTeachingAssignmentController,
} from "./controller";

const router = Router();

// Get All Teaching Assignments
router.get("/", getAllTeachingAssignmentsController);

// Get Teaching Assignment by ID
router.get("/:id", getTeachingAssignmentByIdController);

// Create Teaching Assignment
router.post("/", createTeachingAssignmentController);

// Update Teaching Assignment
router.put("/:id", updateTeachingAssignmentController);

// Delete Teaching Assignment
router.delete("/:id", deleteTeachingAssignmentController);

export default router;