import { Router } from "express";
import {
  createClassroomController,
  getAllClassroomsController,
  getClassroomByIdController,
  updateClassroomController,
  deleteClassroomController,
} from "./controller";
import { validateClassroom, validateId } from "../../middleware/validation.middleware";

const router = Router();

// Get All Classrooms
router.get("/", getAllClassroomsController);

// Get Classroom by ID
router.get("/:id", validateId("classroom"), getClassroomByIdController);

// Create Classroom
router.post("/", validateClassroom, createClassroomController);

// Update Classroom
router.put("/:id", validateId("classroom"), validateClassroom, updateClassroomController);

// Delete Classroom
router.delete("/:id", validateId("classroom"), deleteClassroomController);

export default router;
