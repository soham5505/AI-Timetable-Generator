import { Request, Response } from "express";
import {
  createScheduleProfile,
  getAllScheduleProfiles,
  getScheduleProfileById,
  updateScheduleProfile,
  deleteScheduleProfile,
  type CreateScheduleProfileInput,
} from "./service";

export const createScheduleProfileController = async (req: Request, res: Response) => {
  try {
    const input: CreateScheduleProfileInput = {
      name: req.body.name,
      description: req.body.description,
      workingDays: req.body.workingDays,
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    };
    const profile = await createScheduleProfile(input);
    return res.status(201).json({
      success: true,
      message: "Schedule profile created successfully",
      data: profile,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getAllScheduleProfilesController = async (req: Request, res: Response) => {
  try {
    const profiles = await getAllScheduleProfiles();
    return res.status(200).json({
      success: true,
      message: "Schedule profiles fetched successfully",
      data: profiles,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getScheduleProfileByIdController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const profile = await getScheduleProfileById(id);
    if (!profile) {
      return res.status(404).json({ success: false, message: "Schedule profile not found" });
    }
    return res.status(200).json({
      success: true,
      message: "Schedule profile fetched successfully",
      data: profile,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateScheduleProfileController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const input: CreateScheduleProfileInput = {
      name: req.body.name,
      description: req.body.description,
      workingDays: req.body.workingDays,
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    };
    const profile = await updateScheduleProfile(id, input);
    return res.status(200).json({
      success: true,
      message: "Schedule profile updated successfully",
      data: profile,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteScheduleProfileController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const profile = await deleteScheduleProfile(id);
    return res.status(200).json({
      success: true,
      message: "Schedule profile deleted successfully",
      data: profile,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
