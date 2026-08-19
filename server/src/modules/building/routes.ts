import { Router } from "express";
import {
  createBuildingController,
  getAllBuildingsController,
  getBuildingByIdController,
  updateBuildingController,
  deleteBuildingController,
} from "./controller";
import { validateId, validateBuilding } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", getAllBuildingsController);
router.get("/:id", validateId("building" as any), getBuildingByIdController);
router.post("/", validateBuilding, createBuildingController);
router.put("/:id", validateId("building" as any), validateBuilding, updateBuildingController);
router.delete("/:id", validateId("building" as any), deleteBuildingController);

export default router;
