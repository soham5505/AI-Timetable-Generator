import axios from "axios";
import prisma from "../../lib/prisma";

const SCHEDULER_URL = process.env.SCHEDULER_URL ?? "http://localhost:8000";

// ---------------------------------------------------------------------------
// Types mirroring the Python Pydantic models exactly
// ---------------------------------------------------------------------------

interface SchedulerEntry {
    teacherId: number;
    subjectId: number;
    semesterId: number;
    classroomId: number;
    timeSlotId: number;
}

interface SchedulerResponse {
    status: "success" | "infeasible" | "error";
    entries?: SchedulerEntry[];
    reason?: string;
    message?: string;
}

// ---------------------------------------------------------------------------
// Public service functions
// ---------------------------------------------------------------------------

/**
 * Generate a timetable for all semesters.
 *
 * @param clearExisting  When true, delete existing entries for the affected
 *                       semesters before inserting new ones.
 *                       When false (default), abort if any entries already exist.
 */
export const generateTimetable = async (
    clearExisting = false
): Promise<{ inserted: number; semesterIds: number[] }> => {
    // 1. Fetch all required data from PostgreSQL
    const [assignments, timeSlots, classrooms] = await Promise.all([
        prisma.teachingAssignment.findMany(),
        prisma.timeSlot.findMany(),
        prisma.classroom.findMany(),
    ]);

    if (assignments.length === 0) {
        throw new Error(
            "No teaching assignments found. Please create assignments before generating a timetable."
        );
    }

    const affectedSemesterIds = [...new Set(assignments.map((a) => a.semesterId))];

    // 2. Check for existing entries
    const existingCount = await prisma.timetable.count({
        where: { semesterId: { in: affectedSemesterIds } },
    });

    if (existingCount > 0 && !clearExisting) {
        throw new ConflictError(
            `Timetable already exists for ${existingCount} slot(s) in the target semesters. ` +
            "Pass clearExisting=true to regenerate."
        );
    }

    // 3. Call the scheduler before changing existing data. A scheduler outage or
    // infeasible request must never erase a previously published timetable.
    let result: SchedulerResponse;
    try {
        const response = await axios.post<SchedulerResponse>(
            `${SCHEDULER_URL}/schedule`,
            {
                assignments: assignments.map((a) => ({
                    id: a.id,
                    teacherId: a.teacherId,
                    subjectId: a.subjectId,
                    semesterId: a.semesterId,
                    periodsPerWeek: a.periodsPerWeek,
                    isLab: Boolean(a.isLab),
                })),
                timeSlots: timeSlots.map((s) => ({
                    id: s.id,
                    day: s.day,
                    startTime: s.startTime,
                    endTime: s.endTime,
                })),
                classrooms: classrooms.map((r) => ({
                    id: r.id,
                    name: r.name,
                    building: r.building,
                    capacity: r.capacity,
                    isLabRoom: Boolean(r.isLabRoom),
                })),
                constraints: {},
            },
            { timeout: 120_000 }   // 2-minute hard timeout
        );
        result = response.data;
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`Scheduler service unreachable or returned an error: ${msg}`);
    }

    // 4. Handle non-success responses
    if (result.status === "infeasible") {
        throw new InfeasibleError(
            result.reason ?? "The scheduler could not find a valid timetable."
        );
    }

    if (result.status === "error" || !result.entries) {
        throw new Error(
            result.message ?? "Scheduler returned an unexpected response."
        );
    }

    // 5. Replace and insert atomically only after a valid solution exists.
    const { count } = await prisma.$transaction(async (tx) => {
        if (clearExisting && existingCount > 0) {
            await tx.timetable.deleteMany({
                where: { semesterId: { in: affectedSemesterIds } },
            });
        }

        return tx.timetable.createMany({
            data: result.entries!.map((e) => ({
                teacherId: e.teacherId,
                subjectId: e.subjectId,
                semesterId: e.semesterId,
                classroomId: e.classroomId,
                timeSlotId: e.timeSlotId,
            })),
        });
    });

    return { inserted: count, semesterIds: affectedSemesterIds };
};

// ---------------------------------------------------------------------------
// Custom error classes (let the controller set the right HTTP status)
// ---------------------------------------------------------------------------

export class ConflictError extends Error { }
export class InfeasibleError extends Error { }
