"""
Pydantic models for the scheduler request/response contract.

Kept in a separate file so the API contract is easy to evolve
without touching solver logic.
"""

from typing import List, Optional
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Input models
# ---------------------------------------------------------------------------

class Assignment(BaseModel):
    """A TeachingAssignment from the Node.js backend."""
    id: int
    teacherId: int
    subjectId: int
    semesterId: int
    periodsPerWeek: int = Field(..., ge=1)
    isLab: bool = False
    isLab: bool = False


class TimeSlot(BaseModel):
    """A TimeSlot row from the database."""
    id: int
    day: str
    startTime: str
    endTime: str


class Classroom(BaseModel):
    """A Classroom row from the database."""
    id: int
    name: str
    building: str
    capacity: int
    isLabRoom: bool = False
    isLabRoom: bool = False


class SoftConstraints(BaseModel):
    """
    Reserved for future AI / user-defined soft constraints.
    All fields are optional — ignored in Phase 1 but accepted
    so the API contract does not need breaking changes later.
    """
    avoidSlotIds: Optional[List[int]] = []
    avoidDays: Optional[List[str]] = []
    preferRoomIds: Optional[List[int]] = []
    avoidTeacherSlotIds: Optional[dict] = {}   # e.g. {teacherId: [slotId, ...]}
    maxDailyPeriodsPerTeacher: Optional[int] = None


class ScheduleRequest(BaseModel):
    """Full payload sent by Node.js to POST /schedule."""
    assignments: List[Assignment]
    timeSlots: List[TimeSlot]
    classrooms: List[Classroom]
    constraints: Optional[SoftConstraints] = SoftConstraints()


# ---------------------------------------------------------------------------
# Output models
# ---------------------------------------------------------------------------

class TimetableEntry(BaseModel):
    """
    A single resolved timetable slot.
    Mirrors the Timetable Prisma model fields exactly so Node.js can
    insert rows directly without transformation.
    """
    teacherId: int
    subjectId: int
    semesterId: int
    classroomId: int
    timeSlotId: int


class ScheduleResponse(BaseModel):
    """Response from the scheduler to Node.js."""
    status: str              # "success" | "infeasible" | "error"
    entries: Optional[List[TimetableEntry]] = None
    reason: Optional[str] = None
    message: Optional[str] = None
