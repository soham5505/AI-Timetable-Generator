import { Request, Response } from "express";
import {
  createSchedulePeriod,
  getAllSchedulePeriods,
  getSchedulePeriodById,
  updateSchedulePeriod,
  deleteSchedulePeriod,
  type CreateSchedulePeriodInput,
} from "./service";

export const createSchedulePeriodController = async (req: Request, res: Response) => {
  try {
    const input: CreateSchedulePeriodInput = {
      profileId: Number(req.body.profileId),
      name: req.body.name,
      periodNumber: Number(req.body.periodNumber),
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      orderIndex: Number(req.body.orderIndex),
      isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    };
    const period = await createSchedulePeriod(input);
    return res.status(201).json({
      success: true,
      message: "Schedule period created successfully",
      data: period,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getAllSchedulePeriodsController = async (req: Request, res: Response) => {
  try {
    const profileId = req.query.profileId ? Number(req.query.profileId) : undefined;
    const periods = await getAllSchedulePeriods(profileId);
    return res.status(200).json({
      success: true,
      message: "Schedule periods fetched successfully",
      data: periods,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getSchedulePeriodByIdController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const period = await getSchedulePeriodById(id);
    if (!period) {
      return res.status(404).json({ success: false, message: "Schedule period not found" });
    }
    return res.status(200).json({
      success: true,
      message: "Schedule period fetched successfully",
      data: period,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateSchedulePeriodController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const input: CreateSchedulePeriodInput = {
      profileId: Number(req.body.profileId),
      name: req.body.name,
      periodNumber: Number(req.body.periodNumber),
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      orderIndex: Number(req.body.orderIndex),
      isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    };
    const period = await updateSchedulePeriod(id, input);
    return res.status(200).json({
      success: true,
      message: "Schedule period updated successfully",
      data: period,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteSchedulePeriodController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const period = await deleteSchedulePeriod(id);
    return res.status(200).json({
      success: true,
      message: "Schedule period deleted successfully",
      data: period,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
