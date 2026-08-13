import { Request, Response } from "express";
import {
  createTimetable,
  getAllTimetables,
  getTimetableById,
  updateTimetable,
  deleteTimetable,
  moveTimetable,
  ScheduleConflictError
} from "./service";

export const createTimetableController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      teacherId,
      subjectId,
      classroomId,
      semesterId,
      timeSlotId,
    } = req.body;

    const timetable = await createTimetable(
      Number(teacherId),
      Number(subjectId),
      Number(classroomId),
      Number(semesterId),
      Number(timeSlotId)
    );

    return res.status(201).json({
      success: true,
      message: "Timetable created successfully",
      data: timetable,
    });
  } catch (error) {
    console.error(error);

    if (error instanceof Error) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getAllTimetablesController = async (
  req: Request,
  res: Response
) => {
  try {
    const timetables = await getAllTimetables();

    return res.status(200).json({
      success: true,
      message: "Timetables fetched successfully",
      data: timetables,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getTimetableByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const timetable = await getTimetableById(id);

    if (!timetable) {
      return res.status(404).json({
        success: false,
        message: "Timetable not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Timetable fetched successfully",
      data: timetable,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const updateTimetableController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const {
      teacherId,
      subjectId,
      classroomId,
      semesterId,
      timeSlotId,
    } = req.body;

    const timetable = await updateTimetable(
      id,
      Number(teacherId),
      Number(subjectId),
      Number(classroomId),
      Number(semesterId),
      Number(timeSlotId)
    );

    return res.status(200).json({
      success: true,
      message: "Timetable updated successfully",
      data: timetable,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const deleteTimetableController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const timetable = await deleteTimetable(id);

    return res.status(200).json({
      success: true,
      message: "Timetable deleted successfully",
      data: timetable,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// ============================================================================
// Phase 3: Move Timetable Controller
// ============================================================================
export const moveTimetableController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);
    const { timeSlotId } = req.body;

    if (!timeSlotId) {
      return res.status(400).json({
        success: false,
        message: "timeSlotId is required",
      });
    }

    const updatedTimetable = await moveTimetable(id, Number(timeSlotId));

    return res.status(200).json({
      success: true,
      message: "Timetable moved successfully",
      data: updatedTimetable,
    });
  } catch (error: any) {
    // If it's our structured conflict error
    if (error instanceof ScheduleConflictError) {
      return res.status(409).json({
        success: false,
        error: "SCHEDULE_CONFLICT",
        message: error.mockAiExplanation, // Mock AI serves as natural message
        conflicts: error.conflicts,
      });
    }

    // If it's Prisma P2002 (fallback safety net in case our validation missed something complex)
    if (error.code === 'P2002') {
      return res.status(409).json({
        success: false,
        error: "SCHEDULE_CONFLICT",
        message: "A database constraint was violated, indicating a schedule conflict.",
        conflicts: [{ type: "DATABASE_CONSTRAINT", field: error.meta?.target }],
      });
    }

    console.error(error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
    });
  }
};