import { Router } from "express";
import {
  createZoneController,
  getAllZonesController,
  getZoneByIdController,
  updateZoneController,
  deleteZoneController,
} from "./controller";
import { validateId, validateZone } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", getAllZonesController);
router.get("/:id", validateId("zone" as any), getZoneByIdController);
router.post("/", validateZone, createZoneController);
router.put("/:id", validateId("zone" as any), validateZone, updateZoneController);
router.delete("/:id", validateId("zone" as any), deleteZoneController);

export default router;
