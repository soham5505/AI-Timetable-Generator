import { Router } from "express";
import {
  getAvailabilityController,
  bulkSetAvailabilityController,
  upsertAvailabilityController,
  deleteAvailabilityController,
  clearAvailabilityController,
} from "./controller";

const router = Router();

// GET  /api/faculty-availability/:teacherId         — get all rules for a teacher
router.get("/:teacherId", getAvailabilityController);

// PUT  /api/faculty-availability/:teacherId         — atomically replace all rules
//      Body: { rules: AvailabilityInput[] }
router.put("/:teacherId", bulkSetAvailabilityController);

// POST /api/faculty-availability/:teacherId         — upsert a single rule
//      Body: AvailabilityInput
router.post("/:teacherId", upsertAvailabilityController);

// DELETE /api/faculty-availability/rule/:id         — delete a single rule by its ID
router.delete("/rule/:id", deleteAvailabilityController);

// DELETE /api/faculty-availability/:teacherId       — clear all rules for a teacher
router.delete("/:teacherId", clearAvailabilityController);

export default router;
