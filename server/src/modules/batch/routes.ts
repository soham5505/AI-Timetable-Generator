import { Router } from "express";
import {
  createBatchController,
  getAllBatchesController,
  getBatchByIdController,
  updateBatchController,
  deleteBatchController,
} from "./controller";
import { validateId, validateBatch } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", getAllBatchesController);
router.get("/:id", validateId("batch"), getBatchByIdController);
router.post("/", validateBatch, createBatchController);
router.put("/:id", validateId("batch"), validateBatch, updateBatchController);
router.delete("/:id", validateId("batch"), deleteBatchController);

export default router;
