import { Request, Response } from "express";

import {
  createTeachingAssignment,
  getAllTeachingAssignments,
  getTeachingAssignmentById,
  updateTeachingAssignment,
  deleteTeachingAssignment,
} from "./service";


export const createTeachingAssignmentController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      teacherId,
      subjectId,
      semesterId,
      periodsPerWeek,
      isLab,
    } = req.body;

    const assignment = await createTeachingAssignment(
      Number(teacherId),
      Number(subjectId),
      Number(semesterId),
      Number(periodsPerWeek),
      Boolean(isLab)
    );

    return res.status(201).json({
      success: true,
      message: "Teaching assignment created successfully",
      data: assignment,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getAllTeachingAssignmentsController = async (
  req: Request,
  res: Response
) => {
  try {
    const assignments = await getAllTeachingAssignments();

    return res.status(200).json({
      success: true,
      message: "Teaching assignments fetched successfully",
      data: assignments,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getTeachingAssignmentByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const assignment = await getTeachingAssignmentById(id);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Teaching assignment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Teaching assignment fetched successfully",
      data: assignment,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const updateTeachingAssignmentController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const {
      teacherId,
      subjectId,
      semesterId,
      periodsPerWeek,
      isLab,
    } = req.body;

    const assignment = await updateTeachingAssignment(
      id,
      Number(teacherId),
      Number(subjectId),
      Number(semesterId),
      Number(periodsPerWeek),
      isLab !== undefined ? Boolean(isLab) : undefined
    );

    return res.status(200).json({
      success: true,
      message: "Teaching assignment updated successfully",
      data: assignment,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const deleteTeachingAssignmentController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const assignment = await deleteTeachingAssignment(id);

    return res.status(200).json({
      success: true,
      message: "Teaching assignment deleted successfully",
      data: assignment,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};