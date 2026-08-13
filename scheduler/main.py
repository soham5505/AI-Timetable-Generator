"""
FastAPI entry point for the timetable scheduler microservice.

Single endpoint:
  POST /schedule
    - Accepts ScheduleRequest JSON
    - Runs OR-Tools CP-SAT solver
    - Returns ScheduleResponse JSON

Run locally:
  uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from models import ScheduleRequest, ScheduleResponse
from solver import solve

app = FastAPI(
    title="AI Timetable Scheduler",
    description="OR-Tools CP-SAT microservice — called by the Node.js backend.",
    version="1.0.0",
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
    return {"status": "ok"}


@app.post("/schedule", response_model=ScheduleResponse)
def schedule(request: ScheduleRequest) -> ScheduleResponse:
    """
    Solve the timetabling problem.

    Node.js sends all required data (assignments, slots, rooms, optional
    soft-constraint hints) and receives back a list of TimetableEntry
    objects ready to be inserted into Postgres by Prisma.
    """
    try:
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
        )

    except Exception as exc:  # pragma: no cover
        return ScheduleResponse(
            status="error",
            message=str(exc),
        )
