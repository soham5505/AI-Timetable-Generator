import { Request, Response } from "express";
import {
  createProgram,
  getAllPrograms,
  getProgramById,
  updateProgram,
  deleteProgram,
} from "./service";

export const getAllProgramsController = async (_req: Request, res: Response) => {
  try {
    const programs = await getAllPrograms();
    res.json({ success: true, data: programs });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getProgramByIdController = async (req: Request, res: Response) => {
  try {
    const program = await getProgramById(Number(req.params.id));
    if (!program) return res.status(404).json({ success: false, message: "Program not found." });
    res.json({ success: true, data: program });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const createProgramController = async (req: Request, res: Response) => {
  try {
    const { name, code, departmentId } = req.body as {
      name: string; code: string; departmentId?: number;
    };
    const program = await createProgram(
      name,
      code,
      departmentId ? Number(departmentId) : undefined
    );
    res.status(201).json({ success: true, data: program });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const updateProgramController = async (req: Request, res: Response) => {
  try {
    const { name, code, departmentId } = req.body as {
      name: string; code: string; departmentId?: number;
    };
    const program = await updateProgram(
      Number(req.params.id),
      name,
      code,
      departmentId ? Number(departmentId) : undefined
    );
    res.json({ success: true, data: program });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const deleteProgramController = async (req: Request, res: Response) => {
  try {
    await deleteProgram(Number(req.params.id));
    res.json({ success: true, message: "Program deleted." });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};
