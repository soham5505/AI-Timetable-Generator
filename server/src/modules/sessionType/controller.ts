import { Request, Response } from "express";
import {
  createSessionType,
  getAllSessionTypes,
  getSessionTypeById,
  updateSessionType,
  deleteSessionType,
  type CreateSessionTypeInput,
} from "./service";

export const createSessionTypeController = async (req: Request, res: Response) => {
  try {
    const input: CreateSessionTypeInput = {
      name: req.body.name,
      code: req.body.code,
      durationMinutes: Number(req.body.durationMinutes),
      description: req.body.description,
      profileId: req.body.profileId ? Number(req.body.profileId) : undefined,
      isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    };
    const st = await createSessionType(input);
    return res.status(201).json({
      success: true,
      message: "Session type created successfully",
      data: st,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getAllSessionTypesController = async (req: Request, res: Response) => {
  try {
    const sessionTypes = await getAllSessionTypes();
    return res.status(200).json({
      success: true,
      message: "Session types fetched successfully",
      data: sessionTypes,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getSessionTypeByIdController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const st = await getSessionTypeById(id);
    if (!st) {
      return res.status(404).json({ success: false, message: "Session type not found" });
    }
    return res.status(200).json({
      success: true,
      message: "Session type fetched successfully",
      data: st,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateSessionTypeController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const input: CreateSessionTypeInput = {
      name: req.body.name,
      code: req.body.code,
      durationMinutes: Number(req.body.durationMinutes),
      description: req.body.description,
      profileId: req.body.profileId ? Number(req.body.profileId) : undefined,
      isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    };
    const st = await updateSessionType(id, input);
    return res.status(200).json({
      success: true,
      message: "Session type updated successfully",
      data: st,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteSessionTypeController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const st = await deleteSessionType(id);
    return res.status(200).json({
      success: true,
      message: "Session type deleted successfully",
      data: st,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
