import { Router } from "express";
import {
  createSemesterController,
  getAllSemestersController,
  getSemesterByIdController,
  updateSemesterController,
  deleteSemesterController,
} from "./controller";
import { validateId, validateSemester } from "../../middleware/validation.middleware";

const router = Router();

// Get All Semesters
router.get("/", getAllSemestersController);

// Get Semester by ID
router.get("/:id", validateId("semester"), getSemesterByIdController);

// Create Semester
router.post("/", validateSemester, createSemesterController);

// Update Semester
router.put("/:id", validateId("semester"), validateSemester, updateSemesterController);

// Delete Semester
router.delete("/:id", validateId("semester"), deleteSemesterController);

export default router;
