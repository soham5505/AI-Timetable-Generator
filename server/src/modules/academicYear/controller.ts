import { Request, Response } from "express";
import {
  createAcademicYear,
  getAllAcademicYears,
  getAcademicYearById,
  updateAcademicYear,
  deleteAcademicYear,
} from "./service";

export const getAllAcademicYearsController = async (_req: Request, res: Response) => {
  try {
    const years = await getAllAcademicYears();
    res.json({ success: true, data: years });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getAcademicYearByIdController = async (req: Request, res: Response) => {
  try {
    const year = await getAcademicYearById(Number(req.params.id));
    if (!year) return res.status(404).json({ success: false, message: "Academic year not found." });
    res.json({ success: true, data: year });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const createAcademicYearController = async (req: Request, res: Response) => {
  try {
    const { name, startDate, endDate, isActive } = req.body as {
      name: string; startDate: string; endDate: string; isActive: boolean;
    };
    const year = await createAcademicYear(
      name,
      new Date(startDate),
      new Date(endDate),
      Boolean(isActive)
    );
    res.status(201).json({ success: true, data: year });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const updateAcademicYearController = async (req: Request, res: Response) => {
  try {
    const { name, startDate, endDate, isActive } = req.body as {
      name: string; startDate: string; endDate: string; isActive: boolean;
    };
    const year = await updateAcademicYear(
      Number(req.params.id),
      name,
      new Date(startDate),
      new Date(endDate),
      Boolean(isActive)
    );
    res.json({ success: true, data: year });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const deleteAcademicYearController = async (req: Request, res: Response) => {
  try {
    await deleteAcademicYear(Number(req.params.id));
    res.json({ success: true, message: "Academic year deleted." });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};
