import { Request, Response } from "express";
import {
  createTimeSlot,
  getAllTimeSlots,
  getTimeSlotById,
  updateTimeSlot,
  deleteTimeSlot,
} from "./service";

export const createTimeSlotController = async (
  req: Request,
  res: Response
) => {
  try {
    const { day, startTime, endTime } = req.body;

    const timeSlot = await createTimeSlot(
      day,
      startTime,
      endTime
    );

    return res.status(201).json({
      success: true,
      message: "TimeSlot created successfully",
      data: timeSlot,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getAllTimeSlotsController = async (
  req: Request,
  res: Response
) => {
  try {
    const timeSlots = await getAllTimeSlots();

    return res.status(200).json({
      success: true,
      message: "TimeSlots fetched successfully",
      data: timeSlots,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getTimeSlotByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const timeSlot = await getTimeSlotById(id);

    if (!timeSlot) {
      return res.status(404).json({
        success: false,
        message: "TimeSlot not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "TimeSlot fetched successfully",
      data: timeSlot,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const updateTimeSlotController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const { day, startTime, endTime } = req.body;

    const timeSlot = await updateTimeSlot(
      id,
      day,
      startTime,
      endTime
    );

    return res.status(200).json({
      success: true,
      message: "TimeSlot updated successfully",
      data: timeSlot,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const deleteTimeSlotController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const timeSlot = await deleteTimeSlot(id);

    return res.status(200).json({
      success: true,
      message: "TimeSlot deleted successfully",
      data: timeSlot,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};