"""
Pydantic models for the AI Timetable Generator microservice contract.

Supports both:
  1. Legacy contract: TeachingAssignment + TimeSlot + Classroom
  2. Modern contract (Phase 1-6): TeachingRequirement + CombinedClass + Division +
     Batch + Faculty Constraints + ScheduleProfile + ResourceRequirement
"""

from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# 1. Legacy Input Models (Preserved for 100% Backward Compatibility)
# ---------------------------------------------------------------------------

class Assignment(BaseModel):
    """A legacy TeachingAssignment from the Node.js backend."""
    id: int
    teacherId: int
    subjectId: int
    semesterId: int
    periodsPerWeek: int = Field(..., ge=1)
    isLab: bool = False


class TimeSlot(BaseModel):
    """A TimeSlot row from the database."""
    id: int
    day: str
    startTime: str
    endTime: str
    profileId: Optional[int] = None
    periodId: Optional[int] = None


class Classroom(BaseModel):
    """A Classroom row from the database (extended with Phase 2 capabilities)."""
    id: int
    name: str
    building: str = ""
    buildingId: Optional[int] = None
    zoneId: Optional[int] = None
    capacity: int
    isLabRoom: bool = False
    type: str = "CLASSROOM"  # CLASSROOM | LAB | WORKSHOP | SEMINAR_ROOM | OTHER
    isActive: bool = True
    capabilities: List[str] = Field(default_factory=list)
    posX: Optional[int] = None
    posY: Optional[int] = None
    preferredProgramIds: List[int] = Field(default_factory=list)
    allowedProgramIds: List[int] = Field(default_factory=list)
    restrictedProgramIds: List[int] = Field(default_factory=list)
    preferredDepartmentIds: List[int] = Field(default_factory=list)
    allowedDepartmentIds: List[int] = Field(default_factory=list)


class SoftConstraints(BaseModel):
    """
    Reserved for user-defined and AI soft constraints.
    """
    avoidSlotIds: List[int] = Field(default_factory=list)
    avoidDays: List[str] = Field(default_factory=list)
    preferRoomIds: List[int] = Field(default_factory=list)
    avoidTeacherSlotIds: Dict[str, List[int]] = Field(default_factory=dict)
    maxDailyPeriodsPerTeacher: Optional[int] = None


# ---------------------------------------------------------------------------
# 2. Modern Domain Models (Phases 1 - 6)
# ---------------------------------------------------------------------------

class BatchModel(BaseModel):
    """A lab/practical batch within a Division (Phase 1 & 6)."""
    id: int
    name: str
    divisionId: int
    enrollment: Optional[int] = None
    scheduleProfileId: Optional[int] = None
    isActive: bool = True


class DivisionModel(BaseModel):
    """A division/section within an AcademicLevel & Year (Phase 1)."""
    id: int
    name: str
    academicYearId: int
    academicLevelId: int
    enrollment: int = 0
    programId: Optional[int] = None
    scheduleProfileId: Optional[int] = None
    isActive: bool = True
    batches: List[BatchModel] = Field(default_factory=list)


class ProgramModel(BaseModel):
    """Academic Program (e.g. Information Technology)."""
    id: int
    name: str
    code: str
    departmentId: Optional[int] = None
    scheduleProfileId: Optional[int] = None


class SchedulePeriodModel(BaseModel):
    """A schedulable period slot within a ScheduleProfile (Phase 4)."""
    id: int
    profileId: int
    name: str
    periodNumber: int
    startTime: str
    endTime: str
    orderIndex: int
    isActive: bool = True


class ScheduleBreakModel(BaseModel):
    """A non-schedulable break period (e.g. Lunch) within a ScheduleProfile (Phase 4)."""
    id: int
    profileId: int
    name: str
    type: str = "LUNCH"  # LUNCH | SHORT_BREAK | OTHER
    startTime: str
    endTime: str
    orderIndex: int


class ScheduleProfileModel(BaseModel):
    """A configurable timetable profile with operating hours and working days (Phase 4)."""
    id: int
    name: str
    description: Optional[str] = None
    workingDays: List[str] = Field(default_factory=list)
    startTime: str
    endTime: str
    isActive: bool = True
    periods: List[SchedulePeriodModel] = Field(default_factory=list)
    breaks: List[ScheduleBreakModel] = Field(default_factory=list)


class SessionTypeModel(BaseModel):
    """Configurable Session Type e.g. Lecture (60m), Practical (120m) (Phase 4)."""
    id: int
    name: str
    code: str
    durationMinutes: int
    description: Optional[str] = None
    profileId: Optional[int] = None
    isActive: bool = True


class TeacherModel(BaseModel):
    """Faculty profile (Phase 3)."""
    id: int
    name: str
    email: str
    departmentId: int
    designation: Optional[str] = None
    employeeId: Optional[str] = None
    isActive: bool = True


class FacultyEligibilityModel(BaseModel):
    """Faculty capability mapping to subjects (Phase 3)."""
    id: int
    teacherId: int
    subjectId: int


class FacultyAvailabilityModel(BaseModel):
    """Faculty availability / blackout slot rules (Phase 3)."""
    id: int
    teacherId: int
    day: str
    timeSlotId: Optional[int] = None
    isAvailable: bool = True
    isSoft: bool = False
    note: Optional[str] = None


class FacultyWorkloadModel(BaseModel):
    """Faculty workload limits (Phase 3)."""
    id: int
    teacherId: int
    maxPeriodsPerWeek: Optional[int] = None
    maxPeriodsPerDay: Optional[int] = None
    maxConsecutivePeriods: Optional[int] = None
    notes: Optional[str] = None


class ResourceRequirementModel(BaseModel):
    """Physical room capability requirements attached to a TeachingRequirement (Phase 5)."""
    id: Optional[int] = None
    teachingRequirementId: Optional[int] = None
    resourceType: str = "CLASSROOM"  # CLASSROOM | LAB | WORKSHOP | SEMINAR_ROOM | OTHER
    minimumCapacity: Optional[int] = None
    requiredCapabilities: List[str] = Field(default_factory=list)
    preferredCapabilities: List[str] = Field(default_factory=list)
    notes: Optional[str] = None


class TeachingRequirementModel(BaseModel):
    """
    Core curriculum scheduling requirement binding a Subject to a Division or CombinedClass (Phase 5).
    """
    id: int
    subjectId: int
    divisionId: Optional[int] = None
    combinedClassId: Optional[int] = None
    sessionTypeId: int
    sessionTypeCode: Optional[str] = None
    sessionsPerWeek: int = Field(..., ge=1)
    durationMinutes: Optional[int] = None
    batchRequired: bool = False
    isActive: bool = True
    teacherId: Optional[int] = None  # Pre-assigned faculty if specified
    notes: Optional[str] = None
    resourceRequirements: List[ResourceRequirementModel] = Field(default_factory=list)


class CombinedClassModel(BaseModel):
    """Combined / Joint Class shared across multiple Divisions (Phase 6)."""
    id: int
    name: str
    code: str
    subjectId: int
    divisionIds: List[int] = Field(default_factory=list)
    totalEnrollment: int = 0


# ---------------------------------------------------------------------------
# 3. Unified Request & Response Models
# ---------------------------------------------------------------------------

class ScheduleDiagnostics(BaseModel):
    """Diagnostic metrics and feasibility metadata returned with the response."""
    mode: str = "legacy"
    totalRequirements: int = 0
    totalSessionsRequested: int = 0
    totalClassrooms: int = 0
    totalTimeSlots: int = 0
    warnings: List[str] = Field(default_factory=list)


class ScheduleRequest(BaseModel):
    """
    Unified payload sent by Node.js backend to POST /schedule.
    Supports both legacy assignments and the complete modern domain model.
    """
    mode: str = "auto"  # "auto" | "legacy" | "modern"

    # Legacy fields
    assignments: List[Assignment] = Field(default_factory=list)
    timeSlots: List[TimeSlot] = Field(default_factory=list)
    classrooms: List[Classroom] = Field(default_factory=list)
    constraints: SoftConstraints = Field(default_factory=SoftConstraints)

    # Modern Phase 1-6 domain fields
    requirements: List[TeachingRequirementModel] = Field(default_factory=list)
    combinedClasses: List[CombinedClassModel] = Field(default_factory=list)
    divisions: List[DivisionModel] = Field(default_factory=list)
    batches: List[BatchModel] = Field(default_factory=list)
    programs: List[ProgramModel] = Field(default_factory=list)
    teachers: List[TeacherModel] = Field(default_factory=list)
    facultyEligibilities: List[FacultyEligibilityModel] = Field(default_factory=list)
    facultyAvailabilities: List[FacultyAvailabilityModel] = Field(default_factory=list)
    facultyWorkloads: List[FacultyWorkloadModel] = Field(default_factory=list)
    scheduleProfiles: List[ScheduleProfileModel] = Field(default_factory=list)
    periods: List[SchedulePeriodModel] = Field(default_factory=list)
    breaks: List[ScheduleBreakModel] = Field(default_factory=list)
    sessionTypes: List[SessionTypeModel] = Field(default_factory=list)


class TimetableEntry(BaseModel):
    """
    A single resolved timetable slot.
    Directly compatible with the extended Timetable Prisma model.
    """
    teacherId: int
    subjectId: int
    semesterId: Optional[int] = None
    divisionId: Optional[int] = None
    batchId: Optional[int] = None
    combinedClassId: Optional[int] = None
    classroomId: int
    timeSlotId: int
    periodId: Optional[int] = None
    isCombinedClass: bool = False


class ScheduleResponse(BaseModel):
    """Response returned from the Python scheduler to the Node.js backend."""
    status: str              # "success" | "infeasible" | "error"
    entries: Optional[List[TimetableEntry]] = None
    reason: Optional[str] = None
    message: Optional[str] = None
    diagnostics: Optional[ScheduleDiagnostics] = None
