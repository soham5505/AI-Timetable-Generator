import { Router } from "express";
import {
  validateId,
  validateTeachingRequirement,
} from "../../middleware/validation.middleware";
import {
  createTeachingRequirementController,
  deleteTeachingRequirementController,
  getTeachingRequirementByIdController,
  listTeachingRequirementsController,
  updateTeachingRequirementController,
} from "./controller";

const router = Router();

router.get("/", listTeachingRequirementsController);
router.get("/:id", validateId("teachingRequirement"), getTeachingRequirementByIdController);
router.post("/", validateTeachingRequirement, createTeachingRequirementController);
router.put("/:id", validateId("teachingRequirement"), updateTeachingRequirementController);
router.delete("/:id", validateId("teachingRequirement"), deleteTeachingRequirementController);

export default router;
