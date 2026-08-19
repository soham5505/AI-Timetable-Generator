import { Request, Response } from "express";
import {
  createBuilding,
  getAllBuildings,
  getBuildingById,
  updateBuilding,
  deleteBuilding,
} from "./service";

export const getAllBuildingsController = async (_req: Request, res: Response) => {
  try {
    const buildings = await getAllBuildings();
    res.json({ success: true, data: buildings });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getBuildingByIdController = async (req: Request, res: Response) => {
  try {
    const building = await getBuildingById(Number(req.params.id));
    if (!building) return res.status(404).json({ success: false, message: "Building not found." });
    res.json({ success: true, data: building });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const createBuildingController = async (req: Request, res: Response) => {
  try {
    const { name, code, description, isActive } = req.body as {
      name: string; code: string; description?: string; isActive?: boolean;
    };
    const building = await createBuilding(name, code, description, isActive);
    res.status(201).json({ success: true, data: building });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const updateBuildingController = async (req: Request, res: Response) => {
  try {
    const { name, code, description, isActive } = req.body as {
      name: string; code: string; description?: string; isActive?: boolean;
    };
    const building = await updateBuilding(
      Number(req.params.id),
      name,
      code,
      description,
      isActive
    );
    res.json({ success: true, data: building });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};

export const deleteBuildingController = async (req: Request, res: Response) => {
  try {
    await deleteBuilding(Number(req.params.id));
    res.json({ success: true, message: "Building deleted." });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, message: msg });
  }
};
