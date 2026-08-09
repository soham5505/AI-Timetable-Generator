import { Request, Response } from "express";
import {
  createTeacher,
  getAllTeachers,
  getTeacherById,
  updateTeacher,
  deleteTeacher,
} from "./service";

export const createTeacherController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      name,
      email,
      phone,
      designation,
      departmentId,
    } = req.body;

    const teacher = await createTeacher(
      name,
      email,
      phone,
      designation,
      Number(departmentId)
    );

    return res.status(201).json({
      success: true,
      message: "Teacher created successfully",
      data: teacher,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getAllTeachersController = async (
  req: Request,
  res: Response
) => {
  try {
    const teachers = await getAllTeachers();

    return res.status(200).json({
      success: true,
      message: "Teachers fetched successfully",
      data: teachers,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getTeacherByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const teacher = await getTeacherById(id);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Teacher not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Teacher fetched successfully",
      data: teacher,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const updateTeacherController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const {
      name,
      email,
      phone,
      designation,
      departmentId,
    } = req.body;

    const teacher = await updateTeacher(
      id,
      name,
      email,
      phone,
      designation,
      Number(departmentId)
    );

    return res.status(200).json({
      success: true,
      message: "Teacher updated successfully",
      data: teacher,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const deleteTeacherController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const teacher = await deleteTeacher(id);

    return res.status(200).json({
      success: true,
      message: "Teacher deleted successfully",
      data: teacher,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};