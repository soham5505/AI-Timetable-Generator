import { Router } from "express";
import {
  createTimeSlotController,
  getAllTimeSlotsController,
  getTimeSlotByIdController,
  updateTimeSlotController,
  deleteTimeSlotController,
} from "./controller";

const router = Router();

// Get All TimeSlots
router.get("/", getAllTimeSlotsController);

// Get TimeSlot by ID
router.get("/:id", getTimeSlotByIdController);

// Create TimeSlot
router.post("/", createTimeSlotController);

// Update TimeSlot
router.put("/:id", updateTimeSlotController);

// Delete TimeSlot
router.delete("/:id", deleteTimeSlotController);

export default router;