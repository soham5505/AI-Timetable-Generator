import { Router } from "express";
import { generateTimetableController } from "./controller";

const router = Router();

// POST /api/generate — trigger timetable generation
router.post("/", generateTimetableController);

export default router;
