import { Request, Response } from "express";
import {
  createAcademicLevel,
  getAllAcademicLevels,
  getAcademicLevelById,
  updateAcademicLevel,
  deleteAcademicLevel,
} from "./service";

export const getAllAcademicLevelsController = async (_req: Request, res: Response) => {
  try {
    const levels = await getAllAcademicLevels();
    res.json({ success: true, data: levels });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getAcademicLevelByIdController = async (req: Request, res: Response) => {
  try {
    const level = await getAcademicLevelById(Number(req.params.id));
    if (!level) return res.status(404).json({ success: false, message: "Academic level not found." });
    res.json({ success: true, data: level });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const createAcademicLevelController = async (req: Request, res: Response) => {
  try {
    const { name, orderIndex, programId } = req.body as {
      name: string; orderIndex: number; programId: number;
    };
    const level = await createAcademicLevel(name, Number(orderIndex), Number(programId));
    res.status(201).json({ success: true, data: level });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const updateAcademicLevelController = async (req: Request, res: Response) => {
  try {
    const { name, orderIndex, programId } = req.body as {
      name: string; orderIndex: number; programId: number;
    };
    const level = await updateAcademicLevel(
      Number(req.params.id),
      name,
      Number(orderIndex),
      Number(programId)
    );
    res.json({ success: true, data: level });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const deleteAcademicLevelController = async (req: Request, res: Response) => {
  try {
    await deleteAcademicLevel(Number(req.params.id));
    res.json({ success: true, message: "Academic level deleted." });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};
