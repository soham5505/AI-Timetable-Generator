import { Router } from "express";
import {
  createSchedulePeriodController,
  getAllSchedulePeriodsController,
  getSchedulePeriodByIdController,
  updateSchedulePeriodController,
  deleteSchedulePeriodController,
} from "./controller";
import { validateId, validateSchedulePeriod } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", getAllSchedulePeriodsController);
router.get("/:id", validateId("schedulePeriod"), getSchedulePeriodByIdController);
router.post("/", validateSchedulePeriod, createSchedulePeriodController);
router.put("/:id", validateId("schedulePeriod"), validateSchedulePeriod, updateSchedulePeriodController);
router.delete("/:id", validateId("schedulePeriod"), deleteSchedulePeriodController);

export default router;
