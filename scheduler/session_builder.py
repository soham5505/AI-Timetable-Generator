"""
Phase 7B-1, 7B-2 & 7B-3: Session Expansion, Continuous Block Candidates, and Resource Constraints.

Transforms high-level TeachingRequirement records into discrete SchedulableSession instances,
calculates period durations, computes valid contiguous schedule blocks, and filters valid
classroom candidates based on ResourceRequirement hard constraints.
"""

from typing import List, Dict, Optional, Tuple, Set
import math
from pydantic import BaseModel, Field

from models import (
    TeachingRequirementModel,
    SessionTypeModel,
    DivisionModel,
    BatchModel,
    CombinedClassModel,
    ScheduleProfileModel,
    SchedulePeriodModel,
    ScheduleBreakModel,
    TimeSlot,
    Classroom,
    ResourceRequirementModel,
    FacultyAvailabilityModel,
)


def time_to_minutes(time_str: str) -> int:
    """Converts a 'HH:MM' string to minutes from midnight."""
    if not time_str or ":" not in time_str:
        return 0
    parts = time_str.strip().split(":")
    return int(parts[0]) * 60 + int(parts[1])


def minutes_to_time(minutes: int) -> str:
    """Converts minutes from midnight to 'HH:MM' string."""
    h = minutes // 60
    m = minutes % 60
    return f"{h:02d}:{m:02d}"


class ContiguousBlock(BaseModel):
    """
    A verified contiguous window of N schedule periods on a single working day.
    Guaranteed:
      1. All periods belong to the exact same day.
      2. Consecutive periods have matching boundaries (p[i].endTime == p[i+1].startTime).
      3. Does not cross or overlap any ScheduleBreak.
      4. Stays strictly inside operating profile hours.
    """
    id: str
    day: str
    startTime: str
    endTime: str
    durationPeriods: int
    durationMinutes: int
    timeSlotIds: List[int] = Field(default_factory=list)
    periodNumbers: List[int] = Field(default_factory=list)


class SchedulableSession(BaseModel):
    """
    An atomic schedulable unit representing one weekly occurrence of a curriculum requirement.
    """
    sessionId: str
    requirementId: int
    subjectId: int
    sessionIndex: int  # 1..sessionsPerWeek
    divisionId: Optional[int] = None
    batchId: Optional[int] = None
    batchName: Optional[str] = None
    combinedClassId: Optional[int] = None
    participatingDivisionIds: List[int] = Field(default_factory=list)
    occupiedCohorts: List[str] = Field(default_factory=list)
    sessionTypeId: int
    sessionTypeCode: Optional[str] = None
    durationMinutes: int
    durationPeriods: int
    requiredCapacity: int = 0
    teacherId: Optional[int] = None
    resourceRequirements: List[ResourceRequirementModel] = Field(default_factory=list)
    candidateBlocks: List[ContiguousBlock] = Field(default_factory=list)
    candidateClassroomIds: List[int] = Field(default_factory=list)
    candidateClassrooms: List[Classroom] = Field(default_factory=list)
    preferredCapabilityMatches: Dict[int, List[str]] = Field(default_factory=dict)


def get_session_occupied_cohorts(
    session: SchedulableSession,
    division_batches_map: Optional[Dict[int, List[int]]] = None,
) -> Set[str]:
    """
    Determines all student cohorts (atomic batches or whole divisions) occupied by this session (Phase 7B-4).
    - Batch session: occupies exactly {"batch_<batchId>"}.
    - Whole division session: occupies all active batches of that division (or {"div_<divisionId>"} if no batches).
    - Combined class session: occupies all active batches (or division direct) for each division in participatingDivisionIds.
    """
    if session.occupiedCohorts:
        return set(session.occupiedCohorts)

    cohorts: Set[str] = set()
    div_batches = division_batches_map or {}

    if session.batchId is not None:
        cohorts.add(f"batch_{session.batchId}")
    elif session.combinedClassId is not None:
        for div_id in (session.participatingDivisionIds or []):
            b_list = div_batches.get(div_id, [])
            if b_list:
                for b_id in b_list:
                    cohorts.add(f"batch_{b_id}")
            else:
                cohorts.add(f"div_{div_id}")
    elif session.divisionId is not None:
        b_list = div_batches.get(session.divisionId, [])
        if b_list:
            for b_id in b_list:
                cohorts.add(f"batch_{b_id}")
        else:
            cohorts.add(f"div_{session.divisionId}")

    return cohorts


def is_block_available_for_faculty(
    block: ContiguousBlock,
    teacher_id: Optional[int],
    availabilities: Optional[List[FacultyAvailabilityModel]] = None,
) -> bool:
    """
    Checks whether a contiguous candidate block is valid for a faculty member based on
    HARD availability rules (Phase 7B-5).

    Rules:
      1. Returns True when teacher_id is None.
      2. Returns True when there are no availability records for that teacher.
      3. Examines every atomic slot in block.timeSlotIds.
      4. Rejects the block if ANY slot has a matching HARD unavailable rule:
         - Whole-day blackout: rule.timeSlotId is None and rule.day.strip().lower() == block.day.strip().lower()
         - Specific slot blackout: rule.timeSlotId in block.timeSlotIds
      5. Soft rules (isSoft=True) and explicit available rules (isAvailable=True) do not cause hard rejection.
    """
    if teacher_id is None:
        return True

    if not availabilities:
        return True

    teacher_rules = [a for a in availabilities if a.teacherId == teacher_id]
    if not teacher_rules:
        return True

    block_day_clean = block.day.strip().lower()
    block_slots_set = set(block.timeSlotIds)

    for rule in teacher_rules:
        # We only enforce HARD blackouts (isAvailable=False, isSoft=False)
        if rule.isAvailable or rule.isSoft:
            continue

        rule_day_clean = rule.day.strip().lower() if rule.day else ""

        # Case 1: Whole-day blackout (timeSlotId is None)
        if rule.timeSlotId is None:
            if rule_day_clean == block_day_clean:
                return False

        # Case 2: Specific slot blackout (timeSlotId is not None)
        else:
            if rule.timeSlotId in block_slots_set:
                return False

    return True


# ---------------------------------------------------------------------------
# Block Candidate Generator (Phase 7B-2)
# ---------------------------------------------------------------------------

def compute_contiguous_blocks_for_day(
    day: str,
    slots: List[TimeSlot],
    breaks: List[ScheduleBreakModel],
    required_periods: int,
) -> List[ContiguousBlock]:
    """
    Finds all valid contiguous blocks of length `required_periods` for a single day.
    """
    if required_periods <= 0:
        return []

    # Filter and sort slots for this day by start time in minutes
    day_slots = [s for s in slots if s.day.lower() == day.lower()]
    day_slots.sort(key=lambda s: time_to_minutes(s.startTime))

    if len(day_slots) < required_periods:
        return []

    # Parse breaks on this day (all breaks if profile-wide)
    break_intervals: List[Tuple[int, int]] = []
    for b in breaks:
        b_start = time_to_minutes(b.startTime)
        b_end = time_to_minutes(b.endTime)
        if b_end > b_start:
            break_intervals.append((b_start, b_end))

    valid_blocks: List[ContiguousBlock] = []

    for i in range(len(day_slots) - required_periods + 1):
        candidate_slots = day_slots[i : i + required_periods]
        is_valid = True

        # 1. Check strict contiguity between consecutive periods
        for k in range(len(candidate_slots) - 1):
            s_curr = candidate_slots[k]
            s_next = candidate_slots[k + 1]
            if s_curr.endTime != s_next.startTime:
                is_valid = False
                break

        if not is_valid:
            continue

        # 2. Check break non-crossing
        block_start_min = time_to_minutes(candidate_slots[0].startTime)
        block_end_min = time_to_minutes(candidate_slots[-1].endTime)

        for b_start, b_end in break_intervals:
            # Overlap occurs if max(start1, start2) < min(end1, end2)
            if max(block_start_min, b_start) < min(block_end_min, b_end):
                is_valid = False
                break

        if not is_valid:
            continue

        # Valid candidate block!
        block_id = f"blk_{day}_{candidate_slots[0].startTime.replace(':', '')}_{candidate_slots[-1].endTime.replace(':', '')}"
        valid_blocks.append(
            ContiguousBlock(
                id=block_id,
                day=day,
                startTime=candidate_slots[0].startTime,
                endTime=candidate_slots[-1].endTime,
                durationPeriods=required_periods,
                durationMinutes=block_end_min - block_start_min,
                timeSlotIds=[s.id for s in candidate_slots],
                periodNumbers=[getattr(s, "periodId", idx + 1) or (idx + 1) for idx, s in enumerate(candidate_slots)],
            )
        )

    return valid_blocks


def get_all_candidate_blocks(
    time_slots: List[TimeSlot],
    breaks: List[ScheduleBreakModel],
    working_days: Optional[List[str]],
    required_periods: int,
) -> List[ContiguousBlock]:
    """
    Computes all candidate blocks across all active working days.
    """
    days = working_days if working_days else sorted(list(set(s.day for s in time_slots)))
    all_blocks: List[ContiguousBlock] = []

    for day in days:
        day_blocks = compute_contiguous_blocks_for_day(
            day=day,
            slots=time_slots,
            breaks=breaks,
            required_periods=required_periods,
        )
        all_blocks.extend(day_blocks)

    return all_blocks


# ---------------------------------------------------------------------------
# Resource & Classroom Hard Constraints (Phase 7B-3)
# ---------------------------------------------------------------------------

def calculate_session_required_capacity(
    session: SchedulableSession,
    divisions: Optional[List[DivisionModel]] = None,
    batches: Optional[List[BatchModel]] = None,
    combined_classes: Optional[List[CombinedClassModel]] = None,
) -> int:
    """
    Calculates the minimum room capacity required for a SchedulableSession.
    - Combined class: sum of enrollments of participating divisions.
    - Batch practical: Batch.enrollment (or division enrollment / num_batches).
    - Whole division: Division.enrollment.
    - ResourceRequirement.minimumCapacity (lower bound).
    """
    division_map = {d.id: d for d in (divisions or [])}
    batch_map = {b.id: b for b in (batches or [])}
    combined_map = {cc.id: cc for cc in (combined_classes or [])}

    capacity = 0

    # 1. Base capacity from cohort
    if session.combinedClassId is not None:
        cc = combined_map.get(session.combinedClassId)
        if cc:
            if cc.totalEnrollment > 0:
                capacity = cc.totalEnrollment
            else:
                capacity = sum(division_map[div_id].enrollment for div_id in cc.divisionIds if div_id in division_map)
    elif session.batchId is not None:
        batch = batch_map.get(session.batchId)
        if batch and batch.enrollment is not None and batch.enrollment > 0:
            capacity = batch.enrollment
        elif session.divisionId is not None and session.divisionId in division_map:
            div = division_map[session.divisionId]
            num_batches = len(div.batches) if div.batches else 1
            capacity = max(1, math.ceil(div.enrollment / max(1, num_batches)))
    elif session.divisionId is not None and session.divisionId in division_map:
        capacity = division_map[session.divisionId].enrollment

    # 2. Apply ResourceRequirement lower bound
    for res_req in session.resourceRequirements:
        if res_req.minimumCapacity is not None and res_req.minimumCapacity > 0:
            capacity = max(capacity, res_req.minimumCapacity)

    return capacity


def filter_valid_classrooms_for_session(
    session: SchedulableSession,
    classrooms: List[Classroom],
    required_capacity: int,
) -> Tuple[List[Classroom], Dict[int, List[str]]]:
    """
    Derives valid candidate classrooms satisfying all HARD resource constraints:
      1. Room must be active (isActive == True).
      2. Room capacity must be >= required_capacity.
      3. Resource type must match ResourceRequirement.resourceType (if specified).
      4. Every requiredCapability in ResourceRequirement MUST exist on the room.
      5. Preferred capabilities are retained as soft metadata (do not filter out).
    """
    valid_rooms: List[Classroom] = []
    preferred_matches: Dict[int, List[str]] = {}

    for room in classrooms:
        # Hard Check 1: Active status
        if getattr(room, "isActive", True) is False:
            continue

        # Hard Check 2: Capacity lower bound
        if room.capacity < required_capacity:
            continue

        # Hard Check 3: Resource Type matching
        type_matches = True
        required_caps: Set[str] = set()
        preferred_caps: Set[str] = set()

        if session.resourceRequirements:
            for rr in session.resourceRequirements:
                if rr.resourceType:
                    expected_type = rr.resourceType.upper()
                    actual_type = room.type.upper()
                    if expected_type != actual_type:
                        # Allow backward compatibility for isLabRoom flag if type is LAB
                        if not (expected_type == "LAB" and getattr(room, "isLabRoom", False)):
                            type_matches = False
                            break

                for cap in (rr.requiredCapabilities or []):
                    required_caps.add(cap.lower().strip())
                for cap in (rr.preferredCapabilities or []):
                    preferred_caps.add(cap.lower().strip())
        elif session.sessionTypeCode == "PRAC":
            # Default practical session requires LAB type if no explicit resource requirement
            if room.type.upper() != "LAB" and not getattr(room, "isLabRoom", False):
                type_matches = False

        if not type_matches:
            continue

        # Hard Check 4: Required Capabilities
        room_caps_normalized = {c.lower().strip() for c in (room.capabilities or [])}
        if required_caps:
            if not required_caps.issubset(room_caps_normalized):
                continue

        # Soft Metadata: Check preferred capabilities (does NOT reject room)
        matched_preferred = []
        if preferred_caps:
            for pref in preferred_caps:
                if pref in room_caps_normalized:
                    matched_preferred.append(pref)

        valid_rooms.append(room)
        preferred_matches[room.id] = matched_preferred

    return valid_rooms, preferred_matches


# ---------------------------------------------------------------------------
# Session Expander (Phase 7B-1, 7B-2, 7B-3)
# ---------------------------------------------------------------------------

def expand_teaching_requirements(
    requirements: List[TeachingRequirementModel],
    session_types: List[SessionTypeModel],
    divisions: List[DivisionModel],
    batches: List[BatchModel],
    combined_classes: List[CombinedClassModel],
    schedule_profiles: List[ScheduleProfileModel],
    time_slots: List[TimeSlot],
    breaks: List[ScheduleBreakModel],
    classrooms: Optional[List[Classroom]] = None,
    faculty_availabilities: Optional[List[FacultyAvailabilityModel]] = None,
    base_period_duration: int = 60,
) -> List[SchedulableSession]:
    """
    Expands active TeachingRequirement records into discrete SchedulableSession instances,
    computes contiguous candidate blocks, filters blocks by faculty availability (Phase 7B-5),
    and attaches valid classroom candidates (Phase 7B-3).
    """
    session_type_map = {st.id: st for st in session_types}
    division_map = {d.id: d for d in divisions}
    combined_map = {cc.id: cc for cc in combined_classes}

    # Build division -> active batches lookup
    division_batches_map: Dict[int, List[BatchModel]] = {}
    for b in batches:
        if b.isActive:
            division_batches_map.setdefault(b.divisionId, []).append(b)

    # Also collect batches directly from division objects if embedded
    for d in divisions:
        if d.batches:
            for b in d.batches:
                if b.isActive and b not in division_batches_map.get(d.id, []):
                    division_batches_map.setdefault(d.id, []).append(b)

    division_batch_ids_map: Dict[int, List[int]] = {
        div_id: [b.id for b in b_list] for div_id, b_list in division_batches_map.items()
    }

    expanded_sessions: List[SchedulableSession] = []

    for req in requirements:
        if not req.isActive:
            continue

        # 1. Resolve duration
        session_type = session_type_map.get(req.sessionTypeId)
        effective_duration_minutes = (
            req.durationMinutes
            if req.durationMinutes is not None
            else (session_type.durationMinutes if session_type else 60)
        )

        duration_periods = max(1, math.ceil(effective_duration_minutes / base_period_duration))

        # 2. Resolve working days & breaks for candidate blocks
        candidate_blocks = get_all_candidate_blocks(
            time_slots=time_slots,
            breaks=breaks,
            working_days=None,
            required_periods=duration_periods,
        )

        # Filter candidate blocks by faculty availability if teacher is assigned (Phase 7B-5)
        if req.teacherId is not None and faculty_availabilities:
            candidate_blocks = [
                b for b in candidate_blocks
                if is_block_available_for_faculty(b, req.teacherId, faculty_availabilities)
            ]

        sessions_count = req.sessionsPerWeek

        # 3. Check target: Combined Class vs. Division vs. Batch
        if req.combinedClassId is not None:
            cc = combined_map.get(req.combinedClassId)
            participating_divs = cc.divisionIds if cc else []

            for s_idx in range(1, sessions_count + 1):
                session = SchedulableSession(
                    sessionId=f"req_{req.id}_cc_{req.combinedClassId}_s{s_idx}",
                    requirementId=req.id,
                    subjectId=req.subjectId,
                    sessionIndex=s_idx,
                    divisionId=None,
                    batchId=None,
                    combinedClassId=req.combinedClassId,
                    participatingDivisionIds=participating_divs,
                    sessionTypeId=req.sessionTypeId,
                    sessionTypeCode=req.sessionTypeCode or (session_type.code if session_type else None),
                    durationMinutes=effective_duration_minutes,
                    durationPeriods=duration_periods,
                    teacherId=req.teacherId,
                    resourceRequirements=req.resourceRequirements,
                    candidateBlocks=candidate_blocks,
                )
                session.occupiedCohorts = sorted(list(get_session_occupied_cohorts(session, division_batch_ids_map)))

                # Derive capacity and candidate classrooms
                req_capacity = calculate_session_required_capacity(session, divisions, batches, combined_classes)
                session.requiredCapacity = req_capacity

                if classrooms:
                    valid_rooms, pref_matches = filter_valid_classrooms_for_session(
                        session=session,
                        classrooms=classrooms,
                        required_capacity=req_capacity,
                    )
                    session.candidateClassrooms = valid_rooms
                    session.candidateClassroomIds = [r.id for r in valid_rooms]
                    session.preferredCapabilityMatches = pref_matches

                expanded_sessions.append(session)

        elif req.batchRequired:
            # Batch-level expansion: expand for EACH active batch of the division
            div_id = req.divisionId or 1
            active_batches = division_batches_map.get(div_id, [])

            if not active_batches:
                # If no explicit batches registered, create at least one fallback batch session
                for s_idx in range(1, sessions_count + 1):
                    session = SchedulableSession(
                        sessionId=f"req_{req.id}_div_{div_id}_batch_default_s{s_idx}",
                        requirementId=req.id,
                        subjectId=req.subjectId,
                        sessionIndex=s_idx,
                        divisionId=div_id,
                        batchId=None,
                        batchName="Default Batch",
                        combinedClassId=None,
                        participatingDivisionIds=[div_id],
                        sessionTypeId=req.sessionTypeId,
                        sessionTypeCode=req.sessionTypeCode or (session_type.code if session_type else None),
                        durationMinutes=effective_duration_minutes,
                        durationPeriods=duration_periods,
                        teacherId=req.teacherId,
                        resourceRequirements=req.resourceRequirements,
                        candidateBlocks=candidate_blocks,
                    )
                    session.occupiedCohorts = sorted(list(get_session_occupied_cohorts(session, division_batch_ids_map)))

                    req_capacity = calculate_session_required_capacity(session, divisions, batches, combined_classes)
                    session.requiredCapacity = req_capacity

                    if classrooms:
                        valid_rooms, pref_matches = filter_valid_classrooms_for_session(
                            session=session,
                            classrooms=classrooms,
                            required_capacity=req_capacity,
                        )
                        session.candidateClassrooms = valid_rooms
                        session.candidateClassroomIds = [r.id for r in valid_rooms]
                        session.preferredCapabilityMatches = pref_matches

                    expanded_sessions.append(session)
            else:
                for batch in active_batches:
                    for s_idx in range(1, sessions_count + 1):
                        session = SchedulableSession(
                            sessionId=f"req_{req.id}_div_{div_id}_batch_{batch.id}_s{s_idx}",
                            requirementId=req.id,
                            subjectId=req.subjectId,
                            sessionIndex=s_idx,
                            divisionId=div_id,
                            batchId=batch.id,
                            batchName=batch.name,
                            combinedClassId=None,
                            participatingDivisionIds=[div_id],
                            sessionTypeId=req.sessionTypeId,
                            sessionTypeCode=req.sessionTypeCode or (session_type.code if session_type else None),
                            durationMinutes=effective_duration_minutes,
                            durationPeriods=duration_periods,
                            teacherId=req.teacherId,
                            resourceRequirements=req.resourceRequirements,
                            candidateBlocks=candidate_blocks,
                        )
                        session.occupiedCohorts = sorted(list(get_session_occupied_cohorts(session, division_batch_ids_map)))

                        req_capacity = calculate_session_required_capacity(session, divisions, batches, combined_classes)
                        session.requiredCapacity = req_capacity

                        if classrooms:
                            valid_rooms, pref_matches = filter_valid_classrooms_for_session(
                                session=session,
                                classrooms=classrooms,
                                required_capacity=req_capacity,
                            )
                            session.candidateClassrooms = valid_rooms
                            session.candidateClassroomIds = [r.id for r in valid_rooms]
                            session.preferredCapabilityMatches = pref_matches

                        expanded_sessions.append(session)

        else:
            # Whole-division requirement (batchRequired = False)
            div_id = req.divisionId or 1
            for s_idx in range(1, sessions_count + 1):
                session = SchedulableSession(
                    sessionId=f"req_{req.id}_div_{div_id}_s{s_idx}",
                    requirementId=req.id,
                    subjectId=req.subjectId,
                    sessionIndex=s_idx,
                    divisionId=div_id,
                    batchId=None,
                    combinedClassId=None,
                    participatingDivisionIds=[div_id],
                    sessionTypeId=req.sessionTypeId,
                    sessionTypeCode=req.sessionTypeCode or (session_type.code if session_type else None),
                    durationMinutes=effective_duration_minutes,
                    durationPeriods=duration_periods,
                    teacherId=req.teacherId,
                    resourceRequirements=req.resourceRequirements,
                    candidateBlocks=candidate_blocks,
                )
                session.occupiedCohorts = sorted(list(get_session_occupied_cohorts(session, division_batch_ids_map)))

                req_capacity = calculate_session_required_capacity(session, divisions, batches, combined_classes)
                session.requiredCapacity = req_capacity

                if classrooms:
                    valid_rooms, pref_matches = filter_valid_classrooms_for_session(
                        session=session,
                        classrooms=classrooms,
                        required_capacity=req_capacity,
                    )
                    session.candidateClassrooms = valid_rooms
                    session.candidateClassroomIds = [r.id for r in valid_rooms]
                    session.preferredCapabilityMatches = pref_matches

                expanded_sessions.append(session)

    return expanded_sessions
