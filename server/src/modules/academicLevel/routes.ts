import { Router } from "express";
import {
  createAcademicLevelController,
  getAllAcademicLevelsController,
  getAcademicLevelByIdController,
  updateAcademicLevelController,
  deleteAcademicLevelController,
} from "./controller";
import { validateId, validateAcademicLevel } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", getAllAcademicLevelsController);
router.get("/:id", validateId("academicLevel"), getAcademicLevelByIdController);
router.post("/", validateAcademicLevel, createAcademicLevelController);
router.put("/:id", validateId("academicLevel"), validateAcademicLevel, updateAcademicLevelController);
router.delete("/:id", validateId("academicLevel"), deleteAcademicLevelController);

export default router;
