import { Router } from "express";
import {
  createScheduleProfileController,
  getAllScheduleProfilesController,
  getScheduleProfileByIdController,
  updateScheduleProfileController,
  deleteScheduleProfileController,
} from "./controller";
import { validateId, validateScheduleProfile } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", getAllScheduleProfilesController);
router.get("/:id", validateId("scheduleProfile"), getScheduleProfileByIdController);
router.post("/", validateScheduleProfile, createScheduleProfileController);
router.put("/:id", validateId("scheduleProfile"), validateScheduleProfile, updateScheduleProfileController);
router.delete("/:id", validateId("scheduleProfile"), deleteScheduleProfileController);

export default router;
