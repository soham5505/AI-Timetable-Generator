import { Router } from "express";
import {
  createSessionTypeController,
  getAllSessionTypesController,
  getSessionTypeByIdController,
  updateSessionTypeController,
  deleteSessionTypeController,
} from "./controller";
import { validateId, validateSessionType } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", getAllSessionTypesController);
router.get("/:id", validateId("sessionType"), getSessionTypeByIdController);
router.post("/", validateSessionType, createSessionTypeController);
router.put("/:id", validateId("sessionType"), validateSessionType, updateSessionTypeController);
router.delete("/:id", validateId("sessionType"), deleteSessionTypeController);

export default router;
