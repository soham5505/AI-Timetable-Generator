import { Router } from "express";
import {
  getEligibilitiesController,
  setEligibilitiesController,
  addEligibilityController,
  removeEligibilityController,
} from "./controller";

const router = Router();

// GET  /api/faculty-eligibility/:teacherId          — get all eligibilities for a teacher
router.get("/:teacherId", getEligibilitiesController);

// PUT  /api/faculty-eligibility/:teacherId          — atomically replace the full set
//      Body: { subjectIds: number[] }
router.put("/:teacherId", setEligibilitiesController);

// POST /api/faculty-eligibility/:teacherId/:subjectId  — add a single eligibility
router.post("/:teacherId/:subjectId", addEligibilityController);

// DELETE /api/faculty-eligibility/:teacherId/:subjectId — remove a single eligibility
router.delete("/:teacherId/:subjectId", removeEligibilityController);

export default router;
