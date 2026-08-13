import { Request, Response } from "express";
import {
  createSemester,
  getAllSemesters,
  getSemesterById,
  updateSemester,
  deleteSemester,
} from "./service";

export const createSemesterController = async (
  req: Request,
  res: Response
) => {
  try {
    const { name, number } = req.body;

    const semester = await createSemester(
      name,
      Number(number)
    );

    return res.status(201).json({
      success: true,
      message: "Semester created successfully",
      data: semester,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getAllSemestersController = async (
  req: Request,
  res: Response
) => {
  try {
    const semesters = await getAllSemesters();

    return res.status(200).json({
      success: true,
      message: "Semesters fetched successfully",
      data: semesters,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getSemesterByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const semester = await getSemesterById(id);

    if (!semester) {
      return res.status(404).json({
        success: false,
        message: "Semester not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Semester fetched successfully",
      data: semester,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const updateSemesterController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const { name, number } = req.body;

    const semester = await updateSemester(
      id,
      name,
      Number(number)
    );

    return res.status(200).json({
      success: true,
      message: "Semester updated successfully",
      data: semester,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const deleteSemesterController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const semester = await deleteSemester(id);

    return res.status(200).json({
      success: true,
      message: "Semester deleted successfully",
      data: semester,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};