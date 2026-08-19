import { Request, Response } from "express";
import {
  createScheduleBreak,
  getAllScheduleBreaks,
  getScheduleBreakById,
  updateScheduleBreak,
  deleteScheduleBreak,
  type CreateScheduleBreakInput,
} from "./service";
import { BreakType } from "@prisma/client";

export const createScheduleBreakController = async (req: Request, res: Response) => {
  try {
    const input: CreateScheduleBreakInput = {
      profileId: Number(req.body.profileId),
      name: req.body.name,
      type: req.body.type as BreakType,
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      orderIndex: Number(req.body.orderIndex),
    };
    const b = await createScheduleBreak(input);
    return res.status(201).json({
      success: true,
      message: "Schedule break created successfully",
      data: b,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getAllScheduleBreaksController = async (req: Request, res: Response) => {
  try {
    const profileId = req.query.profileId ? Number(req.query.profileId) : undefined;
    const breaks = await getAllScheduleBreaks(profileId);
    return res.status(200).json({
      success: true,
      message: "Schedule breaks fetched successfully",
      data: breaks,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getScheduleBreakByIdController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const b = await getScheduleBreakById(id);
    if (!b) {
      return res.status(404).json({ success: false, message: "Schedule break not found" });
    }
    return res.status(200).json({
      success: true,
      message: "Schedule break fetched successfully",
      data: b,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateScheduleBreakController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const input: CreateScheduleBreakInput = {
      profileId: Number(req.body.profileId),
      name: req.body.name,
      type: req.body.type as BreakType,
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      orderIndex: Number(req.body.orderIndex),
    };
    const b = await updateScheduleBreak(id, input);
    return res.status(200).json({
      success: true,
      message: "Schedule break updated successfully",
      data: b,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteScheduleBreakController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const b = await deleteScheduleBreak(id);
    return res.status(200).json({
      success: true,
      message: "Schedule break deleted successfully",
      data: b,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
