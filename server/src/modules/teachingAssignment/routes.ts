import { Router } from "express";
import {
  createTeachingAssignmentController,
  getAllTeachingAssignmentsController,
  getTeachingAssignmentByIdController,
  updateTeachingAssignmentController,
  deleteTeachingAssignmentController,
} from "./controller";
import { validateId, validateTeachingAssignment } from "../../middleware/validation.middleware";

const router = Router();

// Get All Teaching Assignments
router.get("/", getAllTeachingAssignmentsController);

// Get Teaching Assignment by ID
router.get("/:id", validateId("teachingAssignment"), getTeachingAssignmentByIdController);

// Create Teaching Assignment
router.post("/", validateTeachingAssignment, createTeachingAssignmentController);

// Update Teaching Assignment
router.put("/:id", validateId("teachingAssignment"), validateTeachingAssignment, updateTeachingAssignmentController);

// Delete Teaching Assignment
router.delete("/:id", validateId("teachingAssignment"), deleteTeachingAssignmentController);

export default router;
