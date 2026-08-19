import { Router } from "express";
import {
  validateCombinedClass,
  validateId,
} from "../../middleware/validation.middleware";
import {
  createCombinedClassController,
  deleteCombinedClassController,
  getCombinedClassByIdController,
  listCombinedClassesController,
  updateCombinedClassController,
} from "./controller";

const router = Router();

router.get("/", listCombinedClassesController);
router.get("/:id", validateId("combinedClass"), getCombinedClassByIdController);
router.post("/", validateCombinedClass, createCombinedClassController);
router.put("/:id", validateId("combinedClass"), updateCombinedClassController);
router.delete("/:id", validateId("combinedClass"), deleteCombinedClassController);

export default router;
