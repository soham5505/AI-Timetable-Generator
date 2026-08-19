import { Request, Response } from "express";
import {
  createTeacher,
  getAllTeachers,
  getTeacherById,
  updateTeacher,
  deleteTeacher,
  type CreateTeacherInput,
} from "./service";

export const createTeacherController = async (req: Request, res: Response) => {
  try {
    const input: CreateTeacherInput = {
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone,
      designation: req.body.designation,
      departmentId: Number(req.body.departmentId),
      employeeId: req.body.employeeId,
      isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    };

    const teacher = await createTeacher(input);

    return res.status(201).json({
      success: true,
      message: "Faculty member created successfully",
      data: teacher,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getAllTeachersController = async (req: Request, res: Response) => {
  try {
    const teachers = await getAllTeachers();
    return res.status(200).json({
      success: true,
      message: "Faculty members fetched successfully",
      data: teachers,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getTeacherByIdController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const teacher = await getTeacherById(id);

    if (!teacher) {
      return res.status(404).json({ success: false, message: "Faculty member not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Faculty member fetched successfully",
      data: teacher,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateTeacherController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const input: CreateTeacherInput = {
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone,
      designation: req.body.designation,
      departmentId: Number(req.body.departmentId),
      employeeId: req.body.employeeId,
      isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    };

    const teacher = await updateTeacher(id, input);

    return res.status(200).json({
      success: true,
      message: "Faculty member updated successfully",
      data: teacher,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteTeacherController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const teacher = await deleteTeacher(id);
    return res.status(200).json({
      success: true,
      message: "Faculty member deleted successfully",
      data: teacher,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};