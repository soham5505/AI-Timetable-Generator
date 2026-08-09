import { Router } from "express";
import {
  createSemesterController,
  getAllSemestersController,
  getSemesterByIdController,
  updateSemesterController,
  deleteSemesterController,
} from "./controller";

const router = Router();

// Get All Semesters
router.get("/", getAllSemestersController);

// Get Semester by ID
router.get("/:id", getSemesterByIdController);

// Create Semester
router.post("/", createSemesterController);

// Update Semester
router.put("/:id", updateSemesterController);

// Delete Semester
router.delete("/:id", deleteSemesterController);

export default router;