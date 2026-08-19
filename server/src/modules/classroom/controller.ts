import { Request, Response } from "express";
import {
  createClassroom,
  getAllClassrooms,
  getClassroomById,
  updateClassroom,
  deleteClassroom,
} from "./service";

export const createClassroomController = async (req: Request, res: Response) => {
  try {
    const classroom = await createClassroom(req.body);
    return res.status(201).json({
      success: true,
      message: "Classroom created successfully",
      data: classroom,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return res.status(500).json({ success: false, message: msg });
  }
};

export const getAllClassroomsController = async (_req: Request, res: Response) => {
  try {
    const classrooms = await getAllClassrooms();
    return res.status(200).json({
      success: true,
      message: "Classrooms fetched successfully",
      data: classrooms,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return res.status(500).json({ success: false, message: msg });
  }
};

export const getClassroomByIdController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const classroom = await getClassroomById(id);
    if (!classroom) {
      return res.status(404).json({ success: false, message: "Classroom not found" });
    }
    return res.status(200).json({
      success: true,
      message: "Classroom fetched successfully",
      data: classroom,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return res.status(500).json({ success: false, message: msg });
  }
};

export const updateClassroomController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const classroom = await updateClassroom(id, req.body);
    return res.status(200).json({
      success: true,
      message: "Classroom updated successfully",
      data: classroom,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return res.status(500).json({ success: false, message: msg });
  }
};

export const deleteClassroomController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const classroom = await deleteClassroom(id);
    return res.status(200).json({
      success: true,
      message: "Classroom deleted successfully",
      data: classroom,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return res.status(500).json({ success: false, message: msg });
  }
};