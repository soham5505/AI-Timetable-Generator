import axios from "axios";
import prisma from "../../lib/prisma";

const SCHEDULER_URL = process.env.SCHEDULER_URL ?? "http://localhost:8000";

// ---------------------------------------------------------------------------
// Types mirroring the Python Pydantic models exactly
// ---------------------------------------------------------------------------

export interface LegacyAssignmentDTO {
    id: number;
    teacherId: number;
    subjectId: number;
    semesterId: number;
    periodsPerWeek: number;
    isLab: boolean;
}

export interface TimeSlotDTO {
    id: number;
    day: string;
    startTime: string;
    endTime: string;
    profileId?: number | null;
    periodId?: number | null;
}

export interface ClassroomDTO {
    id: number;
    name: string;
    building: string;
    buildingId?: number | null;
    zoneId?: number | null;
    capacity: number;
    isLabRoom: boolean;
    type: string;
    capabilities: string[];
    posX?: number | null;
    posY?: number | null;
    preferredProgramIds: number[];
    allowedProgramIds: number[];
    restrictedProgramIds: number[];
    preferredDepartmentIds: number[];
    allowedDepartmentIds: number[];
}

export interface BatchDTO {
    id: number;
    name: string;
    divisionId: number;
    enrollment?: number | null;
    scheduleProfileId?: number | null;
    isActive: boolean;
}

export interface DivisionDTO {
    id: number;
    name: string;
    academicYearId: number;
    academicLevelId: number;
    enrollment: number;
    programId?: number | null;
    scheduleProfileId?: number | null;
    isActive: boolean;
    batches: BatchDTO[];
}

export interface ProgramDTO {
    id: number;
    name: string;
    code: string;
    departmentId?: number | null;
    scheduleProfileId?: number | null;
}

export interface SchedulePeriodDTO {
    id: number;
    profileId: number;
    name: string;
    periodNumber: number;
    startTime: string;
    endTime: string;
    orderIndex: number;
    isActive: boolean;
}

export interface ScheduleBreakDTO {
    id: number;
    profileId: number;
    name: string;
    type: string;
    startTime: string;
    endTime: string;
    orderIndex: number;
}

export interface ScheduleProfileDTO {
    id: number;
    name: string;
    description?: string | null;
    workingDays: string[];
    startTime: string;
    endTime: string;
    isActive: boolean;
    periods: SchedulePeriodDTO[];
    breaks: ScheduleBreakDTO[];
}

export interface SessionTypeDTO {
    id: number;
    name: string;
    code: string;
    durationMinutes: number;
    description?: string | null;
    profileId?: number | null;
    isActive: boolean;
}

export interface TeacherDTO {
    id: number;
    name: string;
    email: string;
    departmentId: number;
    designation?: string | null;
    employeeId?: string | null;
    isActive: boolean;
}

export interface FacultyEligibilityDTO {
    id: number;
    teacherId: number;
    subjectId: number;
}

export interface FacultyAvailabilityDTO {
    id: number;
    teacherId: number;
    day: string;
    timeSlotId?: number | null;
    isAvailable: boolean;
    isSoft: boolean;
    note?: string | null;
}

export interface FacultyWorkloadDTO {
    id: number;
    teacherId: number;
    maxPeriodsPerWeek?: number | null;
    maxPeriodsPerDay?: number | null;
    maxConsecutivePeriods?: number | null;
    notes?: string | null;
}

export interface ResourceRequirementDTO {
    id?: number;
    teachingRequirementId?: number;
    resourceType: string;
    minimumCapacity?: number | null;
    requiredCapabilities: string[];
    preferredCapabilities: string[];
    notes?: string | null;
}

export interface TeachingRequirementDTO {
    id: number;
    subjectId: number;
    divisionId?: number | null;
    combinedClassId?: number | null;
    sessionTypeId: number;
    sessionTypeCode?: string | null;
    sessionsPerWeek: number;
    durationMinutes?: number | null;
    batchRequired: boolean;
    isActive: boolean;
    teacherId?: number | null;
    notes?: string | null;
    resourceRequirements: ResourceRequirementDTO[];
}

export interface CombinedClassDTO {
    id: number;
    name: string;
    code: string;
    subjectId: number;
    divisionIds: number[];
    totalEnrollment: number;
}

export interface ScheduleRequestDTO {
    mode: "auto" | "legacy" | "modern";
    assignments: LegacyAssignmentDTO[];
    timeSlots: TimeSlotDTO[];
    classrooms: ClassroomDTO[];
    constraints: Record<string, unknown>;

    // Modern Phase 1-6 domain data
    requirements: TeachingRequirementDTO[];
    combinedClasses: CombinedClassDTO[];
    divisions: DivisionDTO[];
    batches: BatchDTO[];
    programs: ProgramDTO[];
    teachers: TeacherDTO[];
    facultyEligibilities: FacultyEligibilityDTO[];
    facultyAvailabilities: FacultyAvailabilityDTO[];
    facultyWorkloads: FacultyWorkloadDTO[];
    scheduleProfiles: ScheduleProfileDTO[];
    periods: SchedulePeriodDTO[];
    breaks: ScheduleBreakDTO[];
    sessionTypes: SessionTypeDTO[];
}

export interface SchedulerEntryDTO {
    teacherId: number;
    subjectId: number;
    semesterId?: number | null;
    divisionId?: number | null;
    batchId?: number | null;
    combinedClassId?: number | null;
    classroomId: number;
    timeSlotId: number;
    periodId?: number | null;
    isCombinedClass?: boolean;
}

export interface SchedulerDiagnosticsDTO {
    mode: string;
    totalRequirements: number;
    totalSessionsRequested: number;
    totalClassrooms: number;
    totalTimeSlots: number;
    warnings: string[];
}

export interface SchedulerResponseDTO {
    status: "success" | "infeasible" | "error";
    entries?: SchedulerEntryDTO[];
    reason?: string;
    message?: string;
    diagnostics?: SchedulerDiagnosticsDTO;
}

// ---------------------------------------------------------------------------
// Payload Builders
// ---------------------------------------------------------------------------

/**
 * Builds the complete unified schedule payload including all Phase 1-6 domain data.
 */
export const buildUnifiedSchedulePayload = async (
    forcedMode: "auto" | "legacy" | "modern" = "auto"
): Promise<ScheduleRequestDTO> => {
    const [
        teachingRequirements,
        combinedClasses,
        divisions,
        programs,
        scheduleProfiles,
        schedulePeriods,
        scheduleBreaks,
        sessionTypes,
        teachers,
        facultyEligibilities,
        facultyAvailabilities,
        facultyWorkloads,
        classrooms,
        timeSlots,
        legacyAssignments,
    ] = await Promise.all([
        prisma.teachingRequirement.findMany({
            where: { isActive: true },
            include: {
                resourceRequirements: true,
                sessionType: true,
            },
        }),
        prisma.combinedClass.findMany({
            include: {
                divisions: true,
            },
        }),
        prisma.division.findMany({
            where: { isActive: true },
            include: {
                batches: { where: { isActive: true } },
                academicLevel: true,
            },
        }),
        prisma.program.findMany(),
        prisma.scheduleProfile.findMany({
            where: { isActive: true },
            include: {
                periods: { where: { isActive: true } },
                breaks: true,
            },
        }),
        prisma.schedulePeriod.findMany({ where: { isActive: true } }),
        prisma.scheduleBreak.findMany(),
        prisma.sessionType.findMany({ where: { isActive: true } }),
        prisma.teacher.findMany({ where: { isActive: true } }),
        prisma.facultyEligibility.findMany(),
        prisma.facultyAvailability.findMany(),
        prisma.facultyWorkload.findMany(),
        prisma.classroom.findMany({
            where: { isActive: true },
            include: {
                preferredPrograms: true,
                allowedPrograms: true,
                restrictedPrograms: true,
                preferredDepartments: true,
                allowedDepartments: true,
            },
        }),
        prisma.timeSlot.findMany(),
        prisma.teachingAssignment.findMany(),
    ]);

    const activeRequirements: TeachingRequirementDTO[] = teachingRequirements.map((r) => ({
        id: r.id,
        subjectId: r.subjectId,
        divisionId: r.divisionId,
        combinedClassId: r.combinedClassId,
        sessionTypeId: r.sessionTypeId,
        sessionTypeCode: r.sessionType?.code ?? null,
        sessionsPerWeek: r.sessionsPerWeek,
        durationMinutes: r.durationMinutes ?? r.sessionType?.durationMinutes ?? 60,
        batchRequired: Boolean(r.batchRequired),
        isActive: r.isActive,
        teacherId: r.teacherId ?? null,
        notes: r.notes,
        resourceRequirements: (r.resourceRequirements ?? []).map((rr) => ({
            id: rr.id,
            teachingRequirementId: rr.teachingRequirementId,
            resourceType: rr.resourceType,
            minimumCapacity: rr.minimumCapacity,
            requiredCapabilities: rr.requiredCapabilities ?? [],
            preferredCapabilities: rr.preferredCapabilities ?? [],
            notes: rr.notes,
        })),
    }));

    const activeCombinedClasses: CombinedClassDTO[] = combinedClasses.map((cc) => ({
        id: cc.id,
        name: cc.name,
        code: cc.code,
        subjectId: cc.subjectId,
        divisionIds: cc.divisions.map((d) => d.id),
        totalEnrollment: cc.divisions.reduce((sum, d) => sum + (d.enrollment || 0), 0),
    }));

    const activeDivisions: DivisionDTO[] = divisions.map((d) => ({
        id: d.id,
        name: d.name,
        academicYearId: d.academicYearId,
        academicLevelId: d.academicLevelId,
        enrollment: d.enrollment,
        programId: d.academicLevel?.programId ?? null,
        scheduleProfileId: d.scheduleProfileId,
        isActive: d.isActive,
        batches: d.batches.map((b) => ({
            id: b.id,
            name: b.name,
            divisionId: b.divisionId,
            enrollment: b.enrollment,
            scheduleProfileId: b.scheduleProfileId,
            isActive: b.isActive,
        })),
    }));

    const allBatches: BatchDTO[] = divisions.flatMap((d) =>
        d.batches.map((b) => ({
            id: b.id,
            name: b.name,
            divisionId: b.divisionId,
            enrollment: b.enrollment,
            scheduleProfileId: b.scheduleProfileId,
            isActive: b.isActive,
        }))
    );

    const activeClassrooms: ClassroomDTO[] = classrooms.map((r) => ({
        id: r.id,
        name: r.name,
        building: r.building,
        buildingId: r.buildingId,
        zoneId: r.zoneId,
        capacity: r.capacity,
        isLabRoom: Boolean(r.isLabRoom),
        type: r.type,
        capabilities: r.capabilities ?? [],
        posX: r.posX,
        posY: r.posY,
        preferredProgramIds: r.preferredPrograms.map((p) => p.id),
        allowedProgramIds: r.allowedPrograms.map((p) => p.id),
        restrictedProgramIds: r.restrictedPrograms.map((p) => p.id),
        preferredDepartmentIds: r.preferredDepartments.map((dept) => dept.id),
        allowedDepartmentIds: r.allowedDepartments.map((dept) => dept.id),
    }));

    const activeTimeSlots: TimeSlotDTO[] = timeSlots.map((s) => ({
        id: s.id,
        day: s.day,
        startTime: s.startTime,
        endTime: s.endTime,
        profileId: s.profileId,
        periodId: s.periodId,
    }));

    const legacyMappedAssignments: LegacyAssignmentDTO[] = legacyAssignments.map((a) => ({
        id: a.id,
        teacherId: a.teacherId,
        subjectId: a.subjectId,
        semesterId: a.semesterId,
        periodsPerWeek: a.periodsPerWeek,
        isLab: Boolean(a.isLab),
    }));

    const mode =
        forcedMode !== "auto"
            ? forcedMode
            : activeRequirements.length > 0
                ? "modern"
                : "legacy";

    return {
        mode,
        assignments: legacyMappedAssignments,
        timeSlots: activeTimeSlots,
        classrooms: activeClassrooms,
        constraints: {},

        requirements: activeRequirements,
        combinedClasses: activeCombinedClasses,
        divisions: activeDivisions,
        batches: allBatches,
        programs: programs.map((p) => ({
            id: p.id,
            name: p.name,
            code: p.code,
            departmentId: p.departmentId,
            scheduleProfileId: p.scheduleProfileId,
        })),
        teachers: teachers.map((t) => ({
            id: t.id,
            name: t.name,
            email: t.email,
            departmentId: t.departmentId,
            designation: t.designation,
            employeeId: t.employeeId,
            isActive: t.isActive,
        })),
        facultyEligibilities: facultyEligibilities.map((fe) => ({
            id: fe.id,
            teacherId: fe.teacherId,
            subjectId: fe.subjectId,
        })),
        facultyAvailabilities: facultyAvailabilities.map((fa) => ({
            id: fa.id,
            teacherId: fa.teacherId,
            day: fa.day,
            timeSlotId: fa.timeSlotId,
            isAvailable: fa.isAvailable,
            isSoft: fa.isSoft,
            note: fa.note,
        })),
        facultyWorkloads: facultyWorkloads.map((fw) => ({
            id: fw.id,
            teacherId: fw.teacherId,
            maxPeriodsPerWeek: fw.maxPeriodsPerWeek,
            maxPeriodsPerDay: fw.maxPeriodsPerDay,
            maxConsecutivePeriods: fw.maxConsecutivePeriods,
            notes: fw.notes,
        })),
        scheduleProfiles: scheduleProfiles.map((sp) => ({
            id: sp.id,
            name: sp.name,
            description: sp.description,
            workingDays: sp.workingDays,
            startTime: sp.startTime,
            endTime: sp.endTime,
            isActive: sp.isActive,
            periods: sp.periods.map((p) => ({
                id: p.id,
                profileId: p.profileId,
                name: p.name,
                periodNumber: p.periodNumber,
                startTime: p.startTime,
                endTime: p.endTime,
                orderIndex: p.orderIndex,
                isActive: p.isActive,
            })),
            breaks: sp.breaks.map((b) => ({
                id: b.id,
                profileId: b.profileId,
                name: b.name,
                type: b.type,
                startTime: b.startTime,
                endTime: b.endTime,
                orderIndex: b.orderIndex,
            })),
        })),
        periods: schedulePeriods.map((p) => ({
            id: p.id,
            profileId: p.profileId,
            name: p.name,
            periodNumber: p.periodNumber,
            startTime: p.startTime,
            endTime: p.endTime,
            orderIndex: p.orderIndex,
            isActive: p.isActive,
        })),
        breaks: scheduleBreaks.map((b) => ({
            id: b.id,
            profileId: b.profileId,
            name: b.name,
            type: b.type,
            startTime: b.startTime,
            endTime: b.endTime,
            orderIndex: b.orderIndex,
        })),
        sessionTypes: sessionTypes.map((st) => ({
            id: st.id,
            name: st.name,
            code: st.code,
            durationMinutes: st.durationMinutes,
            description: st.description,
            profileId: st.profileId,
            isActive: st.isActive,
        })),
    };
};

// ---------------------------------------------------------------------------
// Public service functions
// ---------------------------------------------------------------------------

/**
 * Generate a timetable with unified support for legacy assignments and modern requirements.
 */
export const generateTimetable = async (
    clearExisting = false,
    forcedMode: "auto" | "legacy" | "modern" = "auto"
): Promise<{
    inserted: number;
    semesterIds: number[];
    mode: string;
    diagnostics?: SchedulerDiagnosticsDTO;
}> => {
    // 1. Build the unified payload
    const payload = await buildUnifiedSchedulePayload(forcedMode);

    const isModern = payload.mode === "modern";
    const hasWorkload = isModern
        ? payload.requirements.length > 0
        : payload.assignments.length > 0;

    if (!hasWorkload) {
        throw new Error(
            isModern
                ? "No active Teaching Requirements found. Please add teaching requirements before generating a timetable."
                : "No teaching assignments found. Please create assignments before generating a timetable."
        );
    }

    const affectedSemesterIds = isModern
        ? [...new Set(payload.requirements.map((r) => r.divisionId ?? 1))]
        : [...new Set(payload.assignments.map((a) => a.semesterId))];

    // 2. Check for existing entries
    const existingCount = await prisma.timetable.count({
        where: isModern
            ? undefined
            : { semesterId: { in: affectedSemesterIds } },
    });

    if (existingCount > 0 && !clearExisting) {
        throw new ConflictError(
            `Timetable already exists with ${existingCount} slot(s). ` +
            "Pass clearExisting=true to regenerate."
        );
    }

    // 3. Call the Python scheduler microservice
    let result: SchedulerResponseDTO;
    try {
        const response = await axios.post<SchedulerResponseDTO>(
            `${SCHEDULER_URL}/schedule`,
            payload,
            { timeout: 120_000 }
        );
        result = response.data;
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`Scheduler service unreachable or returned an error: ${msg}`);
    }

    // 4. Handle non-success responses
    if (result.status === "infeasible") {
        throw new InfeasibleError(
            result.reason ?? "The scheduler could not find a valid timetable satisfying all constraints."
        );
    }

    if (result.status === "error" || !result.entries) {
        throw new Error(
            result.message ?? "Scheduler returned an unexpected response."
        );
    }

    // 5. Replace and insert atomically
    const { count } = await prisma.$transaction(async (tx) => {
        if (clearExisting && existingCount > 0) {
            if (isModern) {
                await tx.timetable.deleteMany();
            } else {
                await tx.timetable.deleteMany({
                    where: { semesterId: { in: affectedSemesterIds } },
                });
            }
        }

        return tx.timetable.createMany({
            data: result.entries!.map((e) => ({
                teacherId: e.teacherId,
                subjectId: e.subjectId,
                semesterId: e.semesterId ?? (e.divisionId ?? 1),
                batchId: e.batchId ?? null,
                combinedClassId: e.combinedClassId ?? null,
                classroomId: e.classroomId,
                timeSlotId: e.timeSlotId,
            })),
        });
    });

    return {
        inserted: count,
        semesterIds: affectedSemesterIds,
        mode: payload.mode,
        diagnostics: result.diagnostics,
    };
};

// ---------------------------------------------------------------------------
// Custom error classes
// ---------------------------------------------------------------------------

export class ConflictError extends Error { }
export class InfeasibleError extends Error { }
