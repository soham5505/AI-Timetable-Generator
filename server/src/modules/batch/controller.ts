import { Request, Response } from "express";
import {
  createBatch,
  getAllBatches,
  getBatchById,
  updateBatch,
  deleteBatch,
} from "./service";

export const getAllBatchesController = async (_req: Request, res: Response) => {
  try {
    const batches = await getAllBatches();
    res.json({ success: true, data: batches });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getBatchByIdController = async (req: Request, res: Response) => {
  try {
    const batch = await getBatchById(Number(req.params.id));
    if (!batch) return res.status(404).json({ success: false, message: "Batch not found." });
    res.json({ success: true, data: batch });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const createBatchController = async (req: Request, res: Response) => {
  try {
    const { name, divisionId, enrollment, isActive } = req.body as {
      name: string; divisionId: number; enrollment?: number; isActive?: boolean;
    };
    const batch = await createBatch(
      name,
      Number(divisionId),
      enrollment ? Number(enrollment) : undefined,
      isActive !== undefined ? Boolean(isActive) : true
    );
    res.status(201).json({ success: true, data: batch });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const updateBatchController = async (req: Request, res: Response) => {
  try {
    const { name, divisionId, enrollment, isActive } = req.body as {
      name: string; divisionId: number; enrollment?: number; isActive?: boolean;
    };
    const batch = await updateBatch(
      Number(req.params.id),
      name,
      Number(divisionId),
      enrollment ? Number(enrollment) : undefined,
      isActive !== undefined ? Boolean(isActive) : true
    );
    res.json({ success: true, data: batch });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const deleteBatchController = async (req: Request, res: Response) => {
  try {
    await deleteBatch(Number(req.params.id));
    res.json({ success: true, message: "Batch deleted." });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};
