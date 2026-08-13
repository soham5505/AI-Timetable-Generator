import { Router } from "express";
import {
  createTimeSlotController,
  getAllTimeSlotsController,
  getTimeSlotByIdController,
  updateTimeSlotController,
  deleteTimeSlotController,
} from "./controller";
import { validateId, validateTimeSlot } from "../../middleware/validation.middleware";

const router = Router();

// Get All TimeSlots
router.get("/", getAllTimeSlotsController);

// Get TimeSlot by ID
router.get("/:id", validateId("timeSlot"), getTimeSlotByIdController);

// Create TimeSlot
router.post("/", validateTimeSlot, createTimeSlotController);

// Update TimeSlot
router.put("/:id", validateId("timeSlot"), validateTimeSlot, updateTimeSlotController);

// Delete TimeSlot
router.delete("/:id", validateId("timeSlot"), deleteTimeSlotController);

export default router;
