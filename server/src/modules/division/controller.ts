import { Request, Response } from "express";
import {
  createDivision,
  getAllDivisions,
  getDivisionById,
  updateDivision,
  deleteDivision,
} from "./service";

export const getAllDivisionsController = async (_req: Request, res: Response) => {
  try {
    const divisions = await getAllDivisions();
    res.json({ success: true, data: divisions });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getDivisionByIdController = async (req: Request, res: Response) => {
  try {
    const division = await getDivisionById(Number(req.params.id));
    if (!division) return res.status(404).json({ success: false, message: "Division not found." });
    res.json({ success: true, data: division });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const createDivisionController = async (req: Request, res: Response) => {
  try {
    const { name, enrollment, isActive, academicYearId, academicLevelId } = req.body as {
      name: string; enrollment: number; isActive: boolean; academicYearId: number; academicLevelId: number;
    };
    const division = await createDivision(
      name,
      Number(enrollment ?? 0),
      Boolean(isActive ?? true),
      Number(academicYearId),
      Number(academicLevelId)
    );
    res.status(201).json({ success: true, data: division });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const updateDivisionController = async (req: Request, res: Response) => {
  try {
    const { name, enrollment, isActive, academicYearId, academicLevelId } = req.body as {
      name: string; enrollment: number; isActive: boolean; academicYearId: number; academicLevelId: number;
    };
    const division = await updateDivision(
      Number(req.params.id),
      name,
      Number(enrollment ?? 0),
      Boolean(isActive ?? true),
      Number(academicYearId),
      Number(academicLevelId)
    );
    res.json({ success: true, data: division });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const deleteDivisionController = async (req: Request, res: Response) => {
  try {
    await deleteDivision(Number(req.params.id));
    res.json({ success: true, message: "Division deleted." });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};
