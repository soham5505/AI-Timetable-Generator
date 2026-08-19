import { Router } from "express";
import {
  createDivisionController,
  getAllDivisionsController,
  getDivisionByIdController,
  updateDivisionController,
  deleteDivisionController,
} from "./controller";
import { validateId, validateDivision } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", getAllDivisionsController);
router.get("/:id", validateId("division"), getDivisionByIdController);
router.post("/", validateDivision, createDivisionController);
router.put("/:id", validateId("division"), validateDivision, updateDivisionController);
router.delete("/:id", validateId("division"), deleteDivisionController);

export default router;
