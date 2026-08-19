import { Request, Response } from "express";
import {
  getAvailabilityForTeacher,
  bulkSetAvailability,
  upsertAvailability,
  deleteAvailabilityRule,
  clearAvailabilityForTeacher,
  type AvailabilityInput,
} from "./service";

/** GET /api/faculty-availability/:teacherId */
export const getAvailabilityController = async (req: Request, res: Response) => {
  try {
    const teacherId = Number(req.params.teacherId);
    const data = await getAvailabilityForTeacher(teacherId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/** PUT /api/faculty-availability/:teacherId
 *  Body: { rules: AvailabilityInput[] }
 *  Atomically replaces ALL availability rules for the teacher.
 *  Send an empty rules array to clear all rules.
 */
export const bulkSetAvailabilityController = async (req: Request, res: Response) => {
  try {
    const teacherId = Number(req.params.teacherId);
    const rules: AvailabilityInput[] = req.body.rules ?? [];
    const data = await bulkSetAvailability(teacherId, rules);
    return res.status(200).json({
      success: true,
      message: "Availability rules updated",
      data,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/** POST /api/faculty-availability/:teacherId
 *  Body: AvailabilityInput
 *  Upserts a single availability rule.
 */
export const upsertAvailabilityController = async (req: Request, res: Response) => {
  try {
    const teacherId = Number(req.params.teacherId);
    const input: AvailabilityInput = {
      day: req.body.day,
      timeSlotId: req.body.timeSlotId ?? null,
      isAvailable: Boolean(req.body.isAvailable),
      isSoft: req.body.isSoft !== undefined ? Boolean(req.body.isSoft) : false,
      note: req.body.note,
    };
    const data = await upsertAvailability(teacherId, input);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/** DELETE /api/faculty-availability/rule/:id — delete a single rule by its ID */
export const deleteAvailabilityController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    await deleteAvailabilityRule(id);
    return res.status(200).json({ success: true, message: "Availability rule deleted" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/** DELETE /api/faculty-availability/:teacherId — clear all rules for a teacher */
export const clearAvailabilityController = async (req: Request, res: Response) => {
  try {
    const teacherId = Number(req.params.teacherId);
    await clearAvailabilityForTeacher(teacherId);
    return res.status(200).json({ success: true, message: "All availability rules cleared" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
