import { Router } from "express";
import {
  createAcademicYearController,
  getAllAcademicYearsController,
  getAcademicYearByIdController,
  updateAcademicYearController,
  deleteAcademicYearController,
} from "./controller";
import { validateId, validateAcademicYear } from "../../middleware/validation.middleware";

const router = Router();

router.get("/", getAllAcademicYearsController);
router.get("/:id", validateId("academicYear"), getAcademicYearByIdController);
router.post("/", validateAcademicYear, createAcademicYearController);
router.put("/:id", validateId("academicYear"), validateAcademicYear, updateAcademicYearController);
router.delete("/:id", validateId("academicYear"), deleteAcademicYearController);

export default router;
