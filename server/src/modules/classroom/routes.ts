import { Router } from "express";
import {
  createClassroomController,
  getAllClassroomsController,
  getClassroomByIdController,
  updateClassroomController,
  deleteClassroomController,
} from "./controller";

const router = Router();

// Get All Classrooms
router.get("/", getAllClassroomsController);

// Get Classroom by ID
router.get("/:id", getClassroomByIdController);

// Create Classroom
router.post("/", createClassroomController);

// Update Classroom
router.put("/:id", updateClassroomController);

// Delete Classroom
router.delete("/:id", deleteClassroomController);

export default router;