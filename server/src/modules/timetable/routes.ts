import { Router } from "express";
import {
  createTimetableController,
  getAllTimetablesController,
  getTimetableByIdController,
  updateTimetableController,
  deleteTimetableController,
} from "./controller";

const router = Router();

// Get All Timetables
router.get("/", getAllTimetablesController);

// Get Timetable by ID
router.get("/:id", getTimetableByIdController);

// Create Timetable
router.post("/", createTimetableController);

// Update Timetable
router.put("/:id", updateTimetableController);

// Delete Timetable
router.delete("/:id", deleteTimetableController);

export default router;