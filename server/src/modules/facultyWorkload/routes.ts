import { Router } from "express";
import {
  getWorkloadController,
  upsertWorkloadController,
  deleteWorkloadController,
} from "./controller";

const router = Router();

// GET    /api/faculty-workload/:teacherId  — get workload config
router.get("/:teacherId", getWorkloadController);

// PUT    /api/faculty-workload/:teacherId  — create or update workload config
//        Body: { maxPeriodsPerWeek?, maxPeriodsPerDay?, maxConsecutivePeriods?, notes? }
router.put("/:teacherId", upsertWorkloadController);

// DELETE /api/faculty-workload/:teacherId  — remove workload config (resets to unconfigured)
router.delete("/:teacherId", deleteWorkloadController);

export default router;
