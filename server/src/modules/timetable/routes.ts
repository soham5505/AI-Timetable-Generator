import { Router } from "express";
import {
  createTimetableController,
  getAllTimetablesController,
  getTimetableByIdController,
  updateTimetableController,
  deleteTimetableController,
  moveTimetableController, // Added Phase 3
} from "./controller";

const router = Router();

// Get All Timetables
router.get("/", getAllTimetablesController);

// Get Timetable by ID
router.get("/:id", getTimetableByIdController);

// Create Timetable
router.post("/", createTimetableController);

// Update Timetable (Legacy/Full update)
router.put("/:id", updateTimetableController);

// Move Timetable to new TimeSlot (Phase 3 Strict Update)
router.put("/:id/move", moveTimetableController);

// Delete Timetable
router.delete("/:id", deleteTimetableController);

export default router;