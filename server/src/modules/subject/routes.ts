import { Router } from "express";
import {
  createSubjectController,
  getAllSubjectsController,
  getSubjectByIdController,
  updateSubjectController,
  deleteSubjectController,
} from "./controller";
import { validateId, validateSubject } from "../../middleware/validation.middleware";

const router = Router();

// Get All Subjects
router.get("/", getAllSubjectsController);

// Get Subject by ID
router.get("/:id", validateId("subject"), getSubjectByIdController);

// Create Subject
router.post("/", validateSubject, createSubjectController);

// Update Subject
router.put("/:id", validateId("subject"), validateSubject, updateSubjectController);

// Delete Subject
router.delete("/:id", validateId("subject"), deleteSubjectController);

export default router;
