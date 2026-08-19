import { Request, Response } from "express";
import {
  getEligibilitiesForTeacher,
  setEligibilitiesForTeacher,
  addEligibility,
  removeEligibility,
} from "./service";

/** GET /api/faculty-eligibility/:teacherId */
export const getEligibilitiesController = async (req: Request, res: Response) => {
  try {
    const teacherId = Number(req.params.teacherId);
    const data = await getEligibilitiesForTeacher(teacherId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/** PUT /api/faculty-eligibility/:teacherId
 *  Body: { subjectIds: number[] }
 *  Atomically replaces the complete eligibility set for the teacher.
 */
export const setEligibilitiesController = async (req: Request, res: Response) => {
  try {
    const teacherId = Number(req.params.teacherId);
    const subjectIds: number[] = (req.body.subjectIds ?? []).map(Number);
    const data = await setEligibilitiesForTeacher(teacherId, subjectIds);
    return res.status(200).json({
      success: true,
      message: "Teaching eligibility updated",
      data,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/** POST /api/faculty-eligibility/:teacherId/:subjectId — add single */
export const addEligibilityController = async (req: Request, res: Response) => {
  try {
    const teacherId = Number(req.params.teacherId);
    const subjectId = Number(req.params.subjectId);
    const data = await addEligibility(teacherId, subjectId);
    return res.status(201).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/** DELETE /api/faculty-eligibility/:teacherId/:subjectId — remove single */
export const removeEligibilityController = async (req: Request, res: Response) => {
  try {
    const teacherId = Number(req.params.teacherId);
    const subjectId = Number(req.params.subjectId);
    await removeEligibility(teacherId, subjectId);
    return res.status(200).json({ success: true, message: "Eligibility removed" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
