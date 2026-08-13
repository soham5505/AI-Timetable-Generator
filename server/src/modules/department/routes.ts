import { Router } from "express";
import {
  createDepartmentController,
  getAllDepartmentsController,
  getDepartmentByIdController,
  updateDepartmentController,
  deleteDepartmentController,
} from "./controller";
import { validateDepartment, validateId } from "../../middleware/validation.middleware";

const router = Router();

// Get All Departments
router.get("/", getAllDepartmentsController);

// Get Department by ID
router.get("/:id", validateId("department"), getDepartmentByIdController);

// Create Department
router.post("/", validateDepartment, createDepartmentController);

// Update Department
router.put("/:id", validateId("department"), validateDepartment, updateDepartmentController);

// Delete Department
router.delete("/:id", validateId("department"), deleteDepartmentController);

export default router;
