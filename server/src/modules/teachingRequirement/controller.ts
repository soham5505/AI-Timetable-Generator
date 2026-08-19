import { Request, Response } from "express";
import {
  createTeachingRequirement,
  deleteTeachingRequirement,
  getTeachingRequirementById,
  listTeachingRequirements,
  updateTeachingRequirement,
} from "./service";

export const listTeachingRequirementsController = async (req: Request, res: Response) => {
  try {
    const subjectId = req.query.subjectId ? Number(req.query.subjectId) : undefined;
    const divisionId = req.query.divisionId ? Number(req.query.divisionId) : undefined;
    const sessionTypeId = req.query.sessionTypeId ? Number(req.query.sessionTypeId) : undefined;
    const teacherId = req.query.teacherId ? Number(req.query.teacherId) : undefined;

    const requirements = await listTeachingRequirements({ subjectId, divisionId, sessionTypeId, teacherId });
    return res.status(200).json({
      success: true,
      message: "Teaching requirements fetched successfully",
      data: requirements,
    });
  } catch (error) {
    console.error("listTeachingRequirementsController error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getTeachingRequirementByIdController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const requirement = await getTeachingRequirementById(id);
    if (!requirement) {
      return res.status(404).json({ success: false, message: "Teaching requirement not found" });
    }
    return res.status(200).json({
      success: true,
      message: "Teaching requirement fetched successfully",
      data: requirement,
    });
  } catch (error) {
    console.error("getTeachingRequirementByIdController error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const createTeachingRequirementController = async (req: Request, res: Response) => {
  try {
    const requirement = await createTeachingRequirement(req.body);
    return res.status(201).json({
      success: true,
      message: "Teaching requirement created successfully",
      data: requirement,
    });
  } catch (error) {
    console.error("createTeachingRequirementController error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateTeachingRequirementController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const requirement = await updateTeachingRequirement(id, req.body);
    if (!requirement) {
      return res.status(404).json({ success: false, message: "Teaching requirement not found" });
    }
    return res.status(200).json({
      success: true,
      message: "Teaching requirement updated successfully",
      data: requirement,
    });
  } catch (error) {
    console.error("updateTeachingRequirementController error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteTeachingRequirementController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const requirement = await deleteTeachingRequirement(id);
    return res.status(200).json({
      success: true,
      message: "Teaching requirement deleted successfully",
      data: requirement,
    });
  } catch (error) {
    console.error("deleteTeachingRequirementController error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
