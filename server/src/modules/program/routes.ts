import { Router } from "express";
import {
  createProgramController,
  getAllProgramsController,
  getProgramByIdController,
  updateProgramController,
  deleteProgramController,
} from "./controller";
import { validateId, validateProgram } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", getAllProgramsController);
router.get("/:id", validateId("program"), getProgramByIdController);
router.post("/", validateProgram, createProgramController);
router.put("/:id", validateId("program"), validateProgram, updateProgramController);
router.delete("/:id", validateId("program"), deleteProgramController);

export default router;
