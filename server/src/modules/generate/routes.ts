import { Router } from "express";
import {
    generateTimetableController,
    getPayloadPreviewController,
} from "./controller";

const router = Router();

// GET /api/generate/payload — preview full structured JSON payload
router.get("/payload", getPayloadPreviewController);

// POST /api/generate — trigger timetable generation
router.post("/", generateTimetableController);

export default router;
