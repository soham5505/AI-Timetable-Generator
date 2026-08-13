import { Request, Response } from "express";
import {
    generateTimetable,
    ConflictError,
    InfeasibleError,
} from "./service";

/**
 * POST /api/generate
 *
 * Body (optional):
 *   { "clearExisting": true }
 *
 * Responses:
 *   201 — timetable generated successfully
 *   409 — entries already exist and clearExisting was not set to true
 *   422 — solver determined no feasible timetable exists
 *   500 — unexpected server error
 */
export const generateTimetableController = async (
    req: Request,
    res: Response
) => {
    try {
        const clearExisting: boolean = req.body?.clearExisting === true;

        const { inserted, semesterIds } = await generateTimetable(clearExisting);

        return res.status(201).json({
            success: true,
            message: `Timetable generated successfully — ${inserted} slot(s) inserted across semester(s) [${semesterIds.join(", ")}].`,
            data: { inserted, semesterIds },
        });
    } catch (error) {
        console.error("[generate] Error:", error);

        if (error instanceof ConflictError) {
            return res.status(409).json({
                success: false,
                message: error.message,
            });
        }

        if (error instanceof InfeasibleError) {
            return res.status(422).json({
                success: false,
                message: error.message,
            });
        }

        if (error instanceof Error) {
            return res.status(500).json({
                success: false,
                message: error.message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
        });
    }
};
