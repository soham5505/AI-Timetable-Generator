import { Request, Response } from "express";
import {
  getWorkloadForTeacher,
  upsertWorkload,
  deleteWorkload,
  type WorkloadInput,
} from "./service";

/** GET /api/faculty-workload/:teacherId */
export const getWorkloadController = async (req: Request, res: Response) => {
  try {
    const teacherId = Number(req.params.teacherId);
    const data = await getWorkloadForTeacher(teacherId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/** PUT /api/faculty-workload/:teacherId
 *  Body: WorkloadInput — all fields optional/nullable
 *  Creates or updates the workload record for the teacher.
 */
export const upsertWorkloadController = async (req: Request, res: Response) => {
  try {
    const teacherId = Number(req.params.teacherId);
    const input: WorkloadInput = {
      maxPeriodsPerWeek: req.body.maxPeriodsPerWeek !== undefined
        ? (req.body.maxPeriodsPerWeek === null || req.body.maxPeriodsPerWeek === ""
          ? null
          : Number(req.body.maxPeriodsPerWeek))
        : null,
      maxPeriodsPerDay: req.body.maxPeriodsPerDay !== undefined
        ? (req.body.maxPeriodsPerDay === null || req.body.maxPeriodsPerDay === ""
          ? null
          : Number(req.body.maxPeriodsPerDay))
        : null,
      maxConsecutivePeriods: req.body.maxConsecutivePeriods !== undefined
        ? (req.body.maxConsecutivePeriods === null || req.body.maxConsecutivePeriods === ""
          ? null
          : Number(req.body.maxConsecutivePeriods))
        : null,
      notes: req.body.notes ?? null,
    };

    const data = await upsertWorkload(teacherId, input);
    return res.status(200).json({
      success: true,
      message: "Workload configuration saved",
      data,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/** DELETE /api/faculty-workload/:teacherId — remove workload config */
export const deleteWorkloadController = async (req: Request, res: Response) => {
  try {
    const teacherId = Number(req.params.teacherId);
    await deleteWorkload(teacherId);
    return res.status(200).json({ success: true, message: "Workload configuration removed" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
