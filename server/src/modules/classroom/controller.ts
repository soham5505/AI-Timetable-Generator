import { Request, Response } from "express";
import {
  createClassroom,
  getAllClassrooms,
  getClassroomById,
  updateClassroom,
  deleteClassroom,
} from "./service";

export const createClassroomController = async (
  req: Request,
  res: Response
) => {
  try {
    const { name, building, capacity, isLabRoom } = req.body;

    const classroom = await createClassroom(
      name,
      building,
      Number(capacity),
      Boolean(isLabRoom)
    );

    return res.status(201).json({
      success: true,
      message: "Classroom created successfully",
      data: classroom,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getAllClassroomsController = async (
  req: Request,
  res: Response
) => {
  try {
    const classrooms = await getAllClassrooms();

    return res.status(200).json({
      success: true,
      message: "Classrooms fetched successfully",
      data: classrooms,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getClassroomByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const classroom = await getClassroomById(id);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: "Classroom not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Classroom fetched successfully",
      data: classroom,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const updateClassroomController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const { name, building, capacity, isLabRoom } = req.body;

    const classroom = await updateClassroom(
      id,
      name,
      building,
      Number(capacity),
      isLabRoom !== undefined ? Boolean(isLabRoom) : undefined
    );

    return res.status(200).json({
      success: true,
      message: "Classroom updated successfully",
      data: classroom,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const deleteClassroomController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const classroom = await deleteClassroom(id);

    return res.status(200).json({
      success: true,
      message: "Classroom deleted successfully",
      data: classroom,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};