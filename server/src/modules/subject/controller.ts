import { Request, Response } from "express";
import {
  createSubject,
  getAllSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
} from "./service";

export const createSubjectController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      name,
      code,
      credits,
      departmentId,
      description,
      isActive
    } = req.body;

    const subject = await createSubject({
      name,
      code,
      credits: Number(credits),
      departmentId: Number(departmentId),
      description: description ?? null,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    return res.status(201).json({
      success: true,
      message: "Subject created successfully",
      data: subject,
    });
  } catch (error) {
    console.error("createSubjectController error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getAllSubjectsController = async (
  req: Request,
  res: Response
) => {
  try {
    const includeInactive = req.query.includeInactive === "true";
    const subjects = await getAllSubjects(includeInactive);

    return res.status(200).json({
      success: true,
      message: "Subjects fetched successfully",
      data: subjects,
    });
  } catch (error) {
    console.error("getAllSubjectsController error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const getSubjectByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const subject = await getSubjectById(id);

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Subject fetched successfully",
      data: subject,
    });
  } catch (error) {
    console.error("getSubjectByIdController error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const updateSubjectController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const {
      name,
      code,
      credits,
      departmentId,
      description,
      isActive
    } = req.body;

    const subject = await updateSubject(id, {
      ...(name !== undefined ? { name } : {}),
      ...(code !== undefined ? { code } : {}),
      ...(credits !== undefined ? { credits: Number(credits) } : {}),
      ...(departmentId !== undefined ? { departmentId: Number(departmentId) } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
    });

    return res.status(200).json({
      success: true,
      message: "Subject updated successfully",
      data: subject,
    });
  } catch (error) {
    console.error("updateSubjectController error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const deleteSubjectController = async (
  req: Request,
  res: Response
) => {
  try {
    const id = Number(req.params.id);

    const subject = await deleteSubject(id);

    return res.status(200).json({
      success: true,
      message: "Subject deleted successfully",
      data: subject,
    });
  } catch (error) {
    console.error("deleteSubjectController error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};