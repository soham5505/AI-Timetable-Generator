"""
OR-Tools CP-SAT timetable solver.

Supports:
  1. Legacy solve() path (100% backward compatible for TeachingAssignment).
  2. Modern solve_sessions() path (Phase 7B-1, 7B-2, 7B-3) for SchedulableSession
     instances with continuous multi-period blocks and classroom hard constraints.
"""

from typing import List, Dict, Tuple, Optional, Set
try:
    from ortools.sat.python import cp_model
except ImportError:  # pragma: no cover
    cp_model = None

from models import (
    Assignment,
    TimeSlot,
    Classroom,
    SoftConstraints,
    TimetableEntry,
    DivisionModel,
    BatchModel,
    FacultyAvailabilityModel,
)
from session_builder import (
    SchedulableSession,
    ContiguousBlock,
    get_session_occupied_cohorts,
    is_block_available_for_faculty,
)


# ---------------------------------------------------------------------------
# 1. Modern Phase 7B Solver (SchedulableSession + Room & Collision Hard Constraints)
# ---------------------------------------------------------------------------

def solve_sessions(
    sessions: List[SchedulableSession],
    time_slots: List[TimeSlot],
    classrooms: List[Classroom],
    divisions: Optional[List[DivisionModel]] = None,
    batches: Optional[List[BatchModel]] = None,
    faculty_availabilities: Optional[List[FacultyAvailabilityModel]] = None,
) -> Tuple[str, List[TimetableEntry], Optional[str]]:
    """
    Solves SchedulableSession assignments with continuous multi-period candidate blocks,
    classroom resource hard constraints, faculty non-overlap, division/batch/combined-class
    cohort non-overlap, and faculty availability hard constraints (Phase 7B-1 through Phase 7B-5).

    Hard Constraints Enforced:
      1. Each SchedulableSession is assigned to exactly one (candidate_block, candidate_room).
      2. Classroom Non-Overlap: No classroom can host two sessions at overlapping periods.
      3. Faculty Non-Overlap: No faculty member can teach two sessions at overlapping periods.
      4. Student Cohort Non-Overlap: No student cohort (batch, whole division, or combined class)
         can attend two sessions at overlapping periods.
      5. Faculty Availability: No session is assigned to a candidate block where the faculty has a HARD blackout.
    """
    if not sessions:
        return "infeasible", [], "No schedulable sessions provided."

    if not time_slots:
        return "infeasible", [], "No time slots available."

    if not classrooms:
        return "infeasible", [], "No classrooms available."

    # Validate that every session has at least one candidate block and candidate room
    for s in sessions:
        if not s.candidateBlocks:
            return (
                "infeasible",
                [],
                f"Session '{s.sessionId}' (Subject {s.subjectId}, {s.durationPeriods} periods) has no valid continuous candidate blocks.",
            )
        if not s.candidateClassrooms:
            return (
                "infeasible",
                [],
                f"Session '{s.sessionId}' (Subject {s.subjectId}, required capacity {s.requiredCapacity}) has no eligible candidate classrooms.",
            )

    # Build division -> active batch IDs lookup for student cohort resolution
    division_batches_map: Dict[int, List[int]] = {}
    if divisions:
        for d in divisions:
            if d.batches:
                for b in d.batches:
                    if getattr(b, "isActive", True):
                        if b.id not in division_batches_map.setdefault(d.id, []):
                            division_batches_map.setdefault(d.id, []).append(b.id)
    if batches:
        for b in batches:
            if getattr(b, "isActive", True):
                if b.id not in division_batches_map.setdefault(b.divisionId, []):
                    division_batches_map.setdefault(b.divisionId, []).append(b.id)
    for s in sessions:
        if s.divisionId is not None and s.batchId is not None:
            if s.batchId not in division_batches_map.setdefault(s.divisionId, []):
                division_batches_map.setdefault(s.divisionId, []).append(s.batchId)

    # Compute occupied student cohorts for each session
    all_cohorts: Set[str] = set()
    session_cohorts: Dict[int, Set[str]] = {}
    for s_idx, session in enumerate(sessions):
        s_coh = get_session_occupied_cohorts(session, division_batches_map)
        session_cohorts[s_idx] = s_coh
        all_cohorts.update(s_coh)

    # If OR-Tools is available, use CP-SAT
    if cp_model is not None:
        model = cp_model.CpModel()

        # Decision variables: y[(session_idx, block_idx, room_id)] in {0, 1}
        y: Dict[Tuple[int, int, int], cp_model.IntVar] = {}

        for s_idx, session in enumerate(sessions):
            for b_idx, block in enumerate(session.candidateBlocks):
                for room in session.candidateClassrooms:
                    y[(s_idx, b_idx, room.id)] = model.new_bool_var(
                        f"y_s{s_idx}_b{b_idx}_r{room.id}"
                    )

        # Constraint 1: Each session assigned to exactly one (block, room)
        for s_idx, session in enumerate(sessions):
            model.add_exactly_one(
                y[(s_idx, b_idx, room.id)]
                for b_idx, block in enumerate(session.candidateBlocks)
                for room in session.candidateClassrooms
            )

        slot_ids = [ts.id for ts in time_slots]
        room_ids = [r.id for r in classrooms]

        # Constraint 2: Classroom Non-Overlap at Overlapping Periods (Phase 7B-3)
        for room_id in room_ids:
            for slot_id in slot_ids:
                active_vars = []
                for s_idx, session in enumerate(sessions):
                    if any(r.id == room_id for r in session.candidateClassrooms):
                        for b_idx, block in enumerate(session.candidateBlocks):
                            if slot_id in block.timeSlotIds:
                                if (s_idx, b_idx, room_id) in y:
                                    active_vars.append(y[(s_idx, b_idx, room_id)])

                if active_vars:
                    model.add_at_most_one(active_vars)

        # Constraint 3: Faculty Non-Overlap at Overlapping Periods (Phase 7B-4)
        teacher_ids = {s.teacherId for s in sessions if s.teacherId is not None}
        for teacher_id in teacher_ids:
            for slot_id in slot_ids:
                active_vars = []
                for s_idx, session in enumerate(sessions):
                    if session.teacherId == teacher_id:
                        for b_idx, block in enumerate(session.candidateBlocks):
                            if slot_id in block.timeSlotIds:
                                for room in session.candidateClassrooms:
                                    if (s_idx, b_idx, room.id) in y:
                                        active_vars.append(y[(s_idx, b_idx, room.id)])

                if active_vars:
                    model.add_at_most_one(active_vars)

        # Constraint 4: Student Cohort Non-Overlap (Division, Batch & Combined Classes) (Phase 7B-4)
        for cohort in all_cohorts:
            for slot_id in slot_ids:
                active_vars = []
                for s_idx, session in enumerate(sessions):
                    if cohort in session_cohorts[s_idx]:
                        for b_idx, block in enumerate(session.candidateBlocks):
                            if slot_id in block.timeSlotIds:
                                for room in session.candidateClassrooms:
                                    if (s_idx, b_idx, room.id) in y:
                                        active_vars.append(y[(s_idx, b_idx, room.id)])

                if active_vars:
                    model.add_at_most_one(active_vars)

        # Constraint 5: Faculty Availability Hard Constraints (Phase 7B-5)
        if faculty_availabilities:
            for s_idx, session in enumerate(sessions):
                if session.teacherId is not None:
                    for b_idx, block in enumerate(session.candidateBlocks):
                        if not is_block_available_for_faculty(block, session.teacherId, faculty_availabilities):
                            for room in session.candidateClassrooms:
                                if (s_idx, b_idx, room.id) in y:
                                    model.add(y[(s_idx, b_idx, room.id)] == 0)

        solver = cp_model.CpSolver()
        solver.parameters.max_time_in_seconds = 30.0

        status = solver.solve(model)

        if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            entries: List[TimetableEntry] = []
            for s_idx, session in enumerate(sessions):
                for b_idx, block in enumerate(session.candidateBlocks):
                    for room in session.candidateClassrooms:
                        if solver.value(y[(s_idx, b_idx, room.id)]):
                            for slot_id in block.timeSlotIds:
                                entries.append(
                                    TimetableEntry(
                                        teacherId=session.teacherId or 1,
                                        subjectId=session.subjectId,
                                        divisionId=session.divisionId,
                                        batchId=session.batchId,
                                        combinedClassId=session.combinedClassId,
                                        classroomId=room.id,
                                        timeSlotId=slot_id,
                                        isCombinedClass=session.combinedClassId is not None,
                                    )
                                )
            return "success", entries, None

        if status == cp_model.INFEASIBLE:
            return (
                "infeasible",
                [],
                "OR-Tools determined there is no valid timetable satisfying continuous block, faculty, student cohort, and classroom constraints.",
            )

    # Pure Python exact backtracking solver fallback
    def backtrack(
        session_idx: int,
        occupied_room_slots: Set[Tuple[int, int]],
        occupied_teacher_slots: Set[Tuple[int, int]],
        occupied_cohort_slots: Set[Tuple[str, int]],
        current_assignment: List[Tuple[SchedulableSession, ContiguousBlock, Classroom]],
    ) -> Optional[List[Tuple[SchedulableSession, ContiguousBlock, Classroom]]]:
        if session_idx == len(sessions):
            return current_assignment

        curr_session = sessions[session_idx]
        curr_cohorts = session_cohorts[session_idx]

        for block in curr_session.candidateBlocks:
            # Check faculty availability blackout (Phase 7B-5)
            if curr_session.teacherId is not None and faculty_availabilities:
                if not is_block_available_for_faculty(block, curr_session.teacherId, faculty_availabilities):
                    continue

            for room in curr_session.candidateClassrooms:
                clash = False

                # 1. Room collision
                for slot_id in block.timeSlotIds:
                    if (room.id, slot_id) in occupied_room_slots:
                        clash = True
                        break
                if clash:
                    continue

                # 2. Faculty collision
                if curr_session.teacherId is not None:
                    for slot_id in block.timeSlotIds:
                        if (curr_session.teacherId, slot_id) in occupied_teacher_slots:
                            clash = True
                            break
                if clash:
                    continue

                # 3. Student cohort collision (Division / Batch / Combined Class)
                for cohort in curr_cohorts:
                    for slot_id in block.timeSlotIds:
                        if (cohort, slot_id) in occupied_cohort_slots:
                            clash = True
                            break
                    if clash:
                        break
                if clash:
                    continue

                # No clash -> assign and recurse
                new_room_slots = set(occupied_room_slots)
                new_teacher_slots = set(occupied_teacher_slots)
                new_cohort_slots = set(occupied_cohort_slots)

                for slot_id in block.timeSlotIds:
                    new_room_slots.add((room.id, slot_id))
                    if curr_session.teacherId is not None:
                        new_teacher_slots.add((curr_session.teacherId, slot_id))
                    for cohort in curr_cohorts:
                        new_cohort_slots.add((cohort, slot_id))

                res = backtrack(
                    session_idx + 1,
                    new_room_slots,
                    new_teacher_slots,
                    new_cohort_slots,
                    current_assignment + [(curr_session, block, room)],
                )
                if res is not None:
                    return res

        return None

    solution = backtrack(0, set(), set(), set(), [])
    if solution is not None:
        entries: List[TimetableEntry] = []
        for session, block, room in solution:
            for slot_id in block.timeSlotIds:
                entries.append(
                    TimetableEntry(
                        teacherId=session.teacherId or 1,
                        subjectId=session.subjectId,
                        divisionId=session.divisionId,
                        batchId=session.batchId,
                        combinedClassId=session.combinedClassId,
                        classroomId=room.id,
                        timeSlotId=slot_id,
                        isCombinedClass=session.combinedClassId is not None,
                    )
                )
        return "success", entries, None

    return (
        "infeasible",
        [],
        "No valid timetable satisfying continuous block, faculty, student cohort, and classroom constraints.",
    )


# ---------------------------------------------------------------------------
# 2. Legacy Assignment Solver (Preserved for 100% Backward Compatibility)
# ---------------------------------------------------------------------------

def solve(
    assignments: List[Assignment],
    time_slots: List[TimeSlot],
    classrooms: List[Classroom],
    constraints: Optional[SoftConstraints] = None,
) -> Tuple[str, List[TimetableEntry], Optional[str]]:
    """
    Run the legacy CP-SAT solver for TeachingAssignment payloads.
    """
    if not assignments:
        return "infeasible", [], "No teaching assignments provided."

    if not time_slots:
        return "infeasible", [], "No time slots available."

    if not classrooms:
        return "infeasible", [], "No classrooms available."

    if cp_model is None:
        return "infeasible", [], "OR-Tools is required to run the legacy solver."

    model = cp_model.CpModel()

    slot_ids = [s.id for s in time_slots]
    room_ids = [r.id for r in classrooms]

    tasks: List[Dict] = []
    for asgn in assignments:
        for _ in range(asgn.periodsPerWeek):
            tasks.append(
                {
                    "teacherId": asgn.teacherId,
                    "subjectId": asgn.subjectId,
                    "semesterId": asgn.semesterId,
                    "assignmentId": asgn.id,
                    "isLab": asgn.isLab,
                }
            )

    num_tasks = len(tasks)

    x: Dict[Tuple[int, int, int], cp_model.IntVar] = {}
    for t_idx in range(num_tasks):
        for slot_id in slot_ids:
            for room_id in room_ids:
                x[(t_idx, slot_id, room_id)] = model.new_bool_var(
                    f"x_t{t_idx}_s{slot_id}_r{room_id}"
                )

    for t_idx in range(num_tasks):
        model.add_exactly_one(
            x[(t_idx, slot_id, room_id)]
            for slot_id in slot_ids
            for room_id in room_ids
        )

    teacher_ids = set(t["teacherId"] for t in tasks)
    for teacher_id in teacher_ids:
        teacher_task_indices = [
            t_idx
            for t_idx, t in enumerate(tasks)
            if t["teacherId"] == teacher_id
        ]
        for slot_id in slot_ids:
            model.add_at_most_one(
                x[(t_idx, slot_id, room_id)]
                for t_idx in teacher_task_indices
                for room_id in room_ids
            )

    semester_ids = set(t["semesterId"] for t in tasks)
    for semester_id in semester_ids:
        sem_task_indices = [
            t_idx
            for t_idx, t in enumerate(tasks)
            if t["semesterId"] == semester_id
        ]
        for slot_id in slot_ids:
            model.add_at_most_one(
                x[(t_idx, slot_id, room_id)]
                for t_idx in sem_task_indices
                for room_id in room_ids
            )

    for room_id in room_ids:
        for slot_id in slot_ids:
            model.add_at_most_one(
                x[(t_idx, slot_id, room_id)]
                for t_idx in range(num_tasks)
            )

    lab_room_ids = set(r.id for r in classrooms if getattr(r, "isLabRoom", False))
    for t_idx, task in enumerate(tasks):
        if task.get("isLab"):
            for slot_id in slot_ids:
                for room_id in room_ids:
                    if room_id not in lab_room_ids:
                        model.add(x[(t_idx, slot_id, room_id)] == 0)

    days_order = {"Monday": 0, "Tuesday": 1, "Wednesday": 2, "Thursday": 3, "Friday": 4, "Saturday": 5, "Sunday": 6}
    sorted_slots = sorted(time_slots, key=lambda s: (days_order.get(s.day, 99), s.startTime))
    consecutive_pairs = []
    for i in range(len(sorted_slots) - 1):
        s1 = sorted_slots[i]
        s2 = sorted_slots[i + 1]
        if s1.day == s2.day and s1.endTime == s2.startTime:
            consecutive_pairs.append((s1.id, s2.id))

    asgn_tasks = {}
    for t_idx, task in enumerate(tasks):
        asgn_tasks.setdefault(task["assignmentId"], []).append(t_idx)

    for asgn in assignments:
        if getattr(asgn, "isLab", False):
            t_indices = asgn_tasks.get(asgn.id, [])
            for i in range(0, len(t_indices) - 1, 2):
                t1 = t_indices[i]
                t2 = t_indices[i + 1]

                for room_id in lab_room_ids:
                    for slot_id in slot_ids:
                        next_slot = next((s2 for s1, s2 in consecutive_pairs if s1 == slot_id), None)
                        if next_slot is None:
                            model.add(x[(t1, slot_id, room_id)] == 0)
                        else:
                            model.add_implication(x[(t1, slot_id, room_id)], x[(t2, next_slot, room_id)])

    slots_by_day = {}
    for slot in time_slots:
        slots_by_day.setdefault(slot.day, []).append(slot.id)

    for asgn in assignments:
        t_indices = asgn_tasks.get(asgn.id, [])
        for day_slots in slots_by_day.values():
            model.add(
                sum(
                    x[(t_idx, slot_id, room_id)]
                    for t_idx in t_indices
                    for slot_id in day_slots
                    for room_id in room_ids
                )
                <= 2
            )

    _add_soft_constraints(model, x, tasks, slot_ids, room_ids, constraints)

    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 60.0

    status = solver.solve(model)

    if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        entries: List[TimetableEntry] = []
        for t_idx, task in enumerate(tasks):
            for slot_id in slot_ids:
                for room_id in room_ids:
                    if solver.value(x[(t_idx, slot_id, room_id)]):
                        entries.append(
                            TimetableEntry(
                                teacherId=task["teacherId"],
                                subjectId=task["subjectId"],
                                semesterId=task["semesterId"],
                                classroomId=room_id,
                                timeSlotId=slot_id,
                            )
                        )
        return "success", entries, None

    if status == cp_model.INFEASIBLE:
        return (
            "infeasible",
            [],
            "OR-Tools determined there is no valid timetable satisfying all constraints.",
        )

    return (
        "infeasible",
        [],
        f"Solver returned status '{solver.status_name(status)}'.",
    )


def _add_soft_constraints(
    model: cp_model.CpModel,
    x: Dict[Tuple[int, int, int], cp_model.IntVar],
    tasks: List[Dict],
    slot_ids: List[int],
    room_ids: List[int],
    constraints: Optional[SoftConstraints],
) -> None:
    pass
