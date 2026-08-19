import { Request, Response } from "express";
import {
  createZone,
  getAllZones,
  getZoneById,
  updateZone,
  deleteZone,
} from "./service";

export const getAllZonesController = async (_req: Request, res: Response) => {
  try {
    const zones = await getAllZones();
    res.json({ success: true, data: zones });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getZoneByIdController = async (req: Request, res: Response) => {
  try {
    const zone = await getZoneById(Number(req.params.id));
    if (!zone) return res.status(404).json({ success: false, message: "Zone not found." });
    res.json({ success: true, data: zone });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const createZoneController = async (req: Request, res: Response) => {
  try {
    const { name, buildingId, code, description, departmentId, isActive } = req.body as {
      name: string; buildingId: number; code?: string; description?: string; departmentId?: number; isActive?: boolean;
    };
    const zone = await createZone(
      name,
      Number(buildingId),
      code,
      description,
      departmentId ? Number(departmentId) : undefined,
      isActive
    );
    res.status(201).json({ success: true, data: zone });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const updateZoneController = async (req: Request, res: Response) => {
  try {
    const { name, buildingId, code, description, departmentId, isActive } = req.body as {
      name: string; buildingId: number; code?: string; description?: string; departmentId?: number; isActive?: boolean;
    };
    const zone = await updateZone(
      Number(req.params.id),
      name,
      Number(buildingId),
      code,
      description,
      departmentId ? Number(departmentId) : undefined,
      isActive
    );
    res.json({ success: true, data: zone });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const deleteZoneController = async (req: Request, res: Response) => {
  try {
    await deleteZone(Number(req.params.id));
    res.json({ success: true, message: "Zone deleted." });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};
