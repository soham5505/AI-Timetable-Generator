import { Router } from "express";
import {
  createTimetableController,
  getAllTimetablesController,
  getTimetableByIdController,
  updateTimetableController,
  deleteTimetableController,
  moveTimetableController, // Added Phase 3
} from "./controller";
import { validateId, validateMoveTimetable, validateTimetable } from "../../middleware/validation.middleware";

const router = Router();

// Get All Timetables
router.get("/", getAllTimetablesController);

// Get Timetable by ID
router.get("/:id", validateId("timetable"), getTimetableByIdController);

// Create Timetable
router.post("/", validateTimetable, createTimetableController);

// Update Timetable (Legacy/Full update)
router.put("/:id", validateId("timetable"), validateTimetable, updateTimetableController);

// Move Timetable to new TimeSlot (Phase 3 Strict Update)
router.put("/:id/move", validateId("timetable"), validateMoveTimetable, moveTimetableController);

// Delete Timetable
router.delete("/:id", validateId("timetable"), deleteTimetableController);

export default router;
