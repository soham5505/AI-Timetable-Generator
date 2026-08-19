"""
FastAPI entry point for the timetable scheduler microservice.

Single endpoint:
  POST /schedule
    - Accepts unified ScheduleRequest JSON (supporting both legacy assignments and modern Phase 1-6 domain data)
    - Runs OR-Tools CP-SAT solver
    - Returns ScheduleResponse JSON with TimetableEntry items and Diagnostics

Run locally:
  uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from models import (
    ScheduleRequest,
    ScheduleResponse,
    ScheduleDiagnostics,
)
from session_builder import expand_teaching_requirements
from solver import solve, solve_sessions

app = FastAPI(
    title="AI Timetable Scheduler",
    description="OR-Tools CP-SAT microservice — supporting Phase 1-6 academic models and legacy assignments.",
    version="2.0.0",
)

# Allow requests from the Node.js server (and the dev frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    """Liveness check — Node.js can ping this before calling /schedule."""
    return {"status": "ok", "version": "2.0.0"}


@app.post("/schedule", response_model=ScheduleResponse)
def schedule(request: ScheduleRequest) -> ScheduleResponse:
    """
    Solve the timetabling problem.

    Accepts the unified ScheduleRequest payload and dispatches:
      1. Modern Path: expand_teaching_requirements() -> solve_sessions()
      2. Legacy Path: solve() for backward-compatibility with pure Assignment payloads.
    """
    try:
        is_modern = (
            request.mode == "modern"
            or (request.mode == "auto" and bool(request.requirements and len(request.requirements) > 0))
        )

        total_reqs = len(request.requirements) if is_modern else len(request.assignments)
        total_sessions = (
            sum(r.sessionsPerWeek for r in request.requirements)
            if is_modern
            else sum(a.periodsPerWeek for a in request.assignments)
        )

        diagnostics = ScheduleDiagnostics(
            mode="modern" if is_modern else "legacy",
            totalRequirements=total_reqs,
            totalSessionsRequested=total_sessions,
            totalClassrooms=len(request.classrooms),
            totalTimeSlots=len(request.timeSlots),
            warnings=[],
        )

        if is_modern:
            # Modern Phase 7B Scheduling Pipeline
            sessions = expand_teaching_requirements(
                requirements=request.requirements,
                session_types=request.sessionTypes,
                divisions=request.divisions,
                batches=request.batches,
                combined_classes=request.combinedClasses,
                schedule_profiles=request.scheduleProfiles,
                time_slots=request.timeSlots,
                breaks=request.breaks,
                classrooms=request.classrooms,
                faculty_availabilities=request.facultyAvailabilities,
            )

            if not sessions:
                return ScheduleResponse(
                    status="infeasible",
                    reason="No schedulable sessions could be expanded from the provided teaching requirements.",
                    diagnostics=diagnostics,
                )

            status, entries, reason = solve_sessions(
                sessions=sessions,
                time_slots=request.timeSlots,
                classrooms=request.classrooms,
                divisions=request.divisions,
                batches=request.batches,
                faculty_availabilities=request.facultyAvailabilities,
            )

            return ScheduleResponse(
                status=status,
                entries=entries if entries else None,
                reason=reason,
                diagnostics=diagnostics,
            )

        # Legacy Compatibility Scheduling Pipeline (pure Assignment payloads)
        status, entries, reason = solve(
            assignments=request.assignments,
            time_slots=request.timeSlots,
            classrooms=request.classrooms,
            constraints=request.constraints,
        )

        return ScheduleResponse(
            status=status,
            entries=entries if entries else None,
            reason=reason,
            diagnostics=diagnostics,
        )

    except Exception as exc:  # pragma: no cover
        return ScheduleResponse(
            status="error",
            message=str(exc),
        )
