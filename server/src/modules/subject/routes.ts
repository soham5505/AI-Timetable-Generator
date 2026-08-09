import { Router } from "express";
import {
  createSubjectController,
  getAllSubjectsController,
  getSubjectByIdController,
  updateSubjectController,
  deleteSubjectController,
} from "./controller";

const router = Router();

// Get All Subjects
router.get("/", getAllSubjectsController);

// Get Subject by ID
router.get("/:id", getSubjectByIdController);

// Create Subject
router.post("/", createSubjectController);

// Update Subject
router.put("/:id", updateSubjectController);

// Delete Subject
router.delete("/:id", deleteSubjectController);

export default router;