import { Router } from "express";
import {
  createScheduleBreakController,
  getAllScheduleBreaksController,
  getScheduleBreakByIdController,
  updateScheduleBreakController,
  deleteScheduleBreakController,
} from "./controller";
import { validateId, validateScheduleBreak } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", getAllScheduleBreaksController);
router.get("/:id", validateId("scheduleBreak"), getScheduleBreakByIdController);
router.post("/", validateScheduleBreak, createScheduleBreakController);
router.put("/:id", validateId("scheduleBreak"), validateScheduleBreak, updateScheduleBreakController);
router.delete("/:id", validateId("scheduleBreak"), deleteScheduleBreakController);

export default router;
