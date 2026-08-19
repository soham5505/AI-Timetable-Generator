import { Request, Response } from "express";
import {
    generateTimetable,
    buildUnifiedSchedulePayload,
    ConflictError,
    InfeasibleError,
} from "./service";

/**
 * POST /api/generate
 *
 * Body (optional):
 *   { "clearExisting": true, "mode": "auto" | "legacy" | "modern" }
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
        const mode: "auto" | "legacy" | "modern" = req.body?.mode ?? "auto";

        const { inserted, semesterIds, mode: executedMode, diagnostics } =
            await generateTimetable(clearExisting, mode);

        return res.status(201).json({
            success: true,
            message: `Timetable generated successfully (${executedMode} mode) — ${inserted} slot(s) inserted.`,
            data: {
                inserted,
                semesterIds,
                mode: executedMode,
                diagnostics,
            },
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

/**
 * GET /api/generate/payload
 *
 * Returns the full structured JSON payload built from the Phase 1-6 database models
 * without triggering solver execution. Useful for contract verification and debugging.
 */
export const getPayloadPreviewController = async (
    req: Request,
    res: Response
) => {
    try {
        const mode = (req.query.mode as "auto" | "legacy" | "modern") ?? "auto";
        const payload = await buildUnifiedSchedulePayload(mode);

        return res.status(200).json({
            success: true,
            data: payload,
        });
    } catch (error) {
        console.error("[generate] Payload preview error:", error);
        return res.status(500).json({
            success: false,
            message: error instanceof Error ? error.message : "Failed to build payload",
        });
    }
};
