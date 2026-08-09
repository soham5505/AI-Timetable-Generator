import { Router } from "express";
import {
  createDepartmentController,
  getAllDepartmentsController,
  getDepartmentByIdController,
  updateDepartmentController,
  deleteDepartmentController,
} from "./controller";

const router = Router();

// Get All Departments
router.get("/", getAllDepartmentsController);

// Get Department by ID
router.get("/:id", getDepartmentByIdController);

// Create Department
router.post("/", createDepartmentController);

// Update Department
router.put("/:id", updateDepartmentController);

// Delete Department
router.delete("/:id", deleteDepartmentController);

export default router;