import { Request, Response } from "express";
import {
  createCombinedClass,
  deleteCombinedClass,
  getCombinedClassById,
  listCombinedClasses,
  updateCombinedClass,
} from "./service";

export const listCombinedClassesController = async (req: Request, res: Response) => {
  try {
    const list = await listCombinedClasses();
    return res.status(200).json({
      success: true,
      message: "Combined classes fetched successfully",
      data: list,
    });
  } catch (error) {
    console.error("listCombinedClassesController error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getCombinedClassByIdController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const item = await getCombinedClassById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: "Combined class not found" });
    }
    return res.status(200).json({
      success: true,
      message: "Combined class fetched successfully",
      data: item,
    });
  } catch (error) {
    console.error("getCombinedClassByIdController error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const createCombinedClassController = async (req: Request, res: Response) => {
  try {
    const item = await createCombinedClass(req.body);
    return res.status(201).json({
      success: true,
      message: "Combined class created successfully",
      data: item,
    });
  } catch (error: any) {
    console.error("createCombinedClassController error:", error);
    return res.status(500).json({ success: false, message: error.message ?? "Internal Server Error" });
  }
};

export const updateCombinedClassController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const item = await updateCombinedClass(id, req.body);
    if (!item) {
      return res.status(404).json({ success: false, message: "Combined class not found" });
    }
    return res.status(200).json({
      success: true,
      message: "Combined class updated successfully",
      data: item,
    });
  } catch (error: any) {
    console.error("updateCombinedClassController error:", error);
    return res.status(500).json({ success: false, message: error.message ?? "Internal Server Error" });
  }
};

export const deleteCombinedClassController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const item = await deleteCombinedClass(id);
    return res.status(200).json({
      success: true,
      message: "Combined class deleted successfully",
      data: item,
    });
  } catch (error) {
    console.error("deleteCombinedClassController error:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
