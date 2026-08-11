"""
OR-Tools CP-SAT timetable solver.

Constraint model:
  Variables:
    x[(task_idx, slot_id, room_id)] ∈ {0, 1}

  Hard Constraints:
    1. Each task assigned to exactly one (slot, room)
    2. Teacher teaches at most once per slot
    3. Semester has at most one class per slot
    4. Classroom hosts at most one class per slot

  Objective: SATISFY (Phase 1 — feasibility only)

Extensibility:
  - Add soft constraints or an objective function inside `_add_soft_constraints`.
  - The `constraints` parameter (SoftConstraints) is threaded through but
    unused in Phase 1. Wire it up here when implementing Phase 6+.
"""

from typing import List, Dict, Tuple, Optional
from ortools.sat.python import cp_model

from models import (
    Assignment,
    TimeSlot,
    Classroom,
    SoftConstraints,
    TimetableEntry,
)


def solve(
    assignments: List[Assignment],
    time_slots: List[TimeSlot],
    classrooms: List[Classroom],
    constraints: Optional[SoftConstraints] = None,
) -> Tuple[str, List[TimetableEntry], Optional[str]]:
    """
    Run the CP-SAT solver.

    Returns:
        (status, entries, reason)
        - status: "success" | "infeasible" | "error"
        - entries: list of TimetableEntry on success, else []
        - reason: human-readable explanation on non-success
    """
    if not assignments:
        return "infeasible", [], "No teaching assignments provided."

    if not time_slots:
        return "infeasible", [], "No time slots available."

    if not classrooms:
        return "infeasible", [], "No classrooms available."

    model = cp_model.CpModel()

    slot_ids = [s.id for s in time_slots]
    room_ids = [r.id for r in classrooms]

    # ------------------------------------------------------------------
    # Expand assignments into individual tasks.
    # Each task represents one period that must be scheduled.
    # ------------------------------------------------------------------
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

    # ------------------------------------------------------------------
    # Decision variables: x[(task_idx, slot_id, room_id)] ∈ {0, 1}
    # ------------------------------------------------------------------
    x: Dict[Tuple[int, int, int], cp_model.IntVar] = {}
    for t_idx in range(num_tasks):
        for slot_id in slot_ids:
            for room_id in room_ids:
                x[(t_idx, slot_id, room_id)] = model.new_bool_var(
                    f"x_t{t_idx}_s{slot_id}_r{room_id}"
                )

    # ------------------------------------------------------------------
    # Constraint 1: Each task is assigned to exactly one (slot, room)
    # ------------------------------------------------------------------
    for t_idx in range(num_tasks):
        model.add_exactly_one(
            x[(t_idx, slot_id, room_id)]
            for slot_id in slot_ids
            for room_id in room_ids
        )

    # ------------------------------------------------------------------
    # Constraint 2: Teacher teaches at most once per slot
    # ------------------------------------------------------------------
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

    # ------------------------------------------------------------------
    # Constraint 3: Semester has at most one class per slot
    # ------------------------------------------------------------------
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

    # ------------------------------------------------------------------
    # Constraint 4: Classroom hosts at most one class per slot
    # ------------------------------------------------------------------
    for room_id in room_ids:
        for slot_id in slot_ids:
            model.add_at_most_one(
                x[(t_idx, slot_id, room_id)]
                for t_idx in range(num_tasks)
            )

    # ------------------------------------------------------------------
    # Constraint 5: Labs must be in Lab Rooms
    # ------------------------------------------------------------------
    lab_room_ids = set(r.id for r in classrooms if getattr(r, "isLabRoom", False))
    for t_idx, task in enumerate(tasks):
        if task.get("isLab"):
            for slot_id in slot_ids:
                for room_id in room_ids:
                    if room_id not in lab_room_ids:
                        model.add(x[(t_idx, slot_id, room_id)] == 0)

    # ------------------------------------------------------------------
    # Constraint 6: Labs must be in consecutive timeslots
    # ------------------------------------------------------------------
    days_order = {"Monday": 0, "Tuesday": 1, "Wednesday": 2, "Thursday": 3, "Friday": 4, "Saturday": 5, "Sunday": 6}
    sorted_slots = sorted(time_slots, key=lambda s: (days_order.get(s.day, 99), s.startTime))
    consecutive_pairs = []
    for i in range(len(sorted_slots) - 1):
        s1 = sorted_slots[i]
        s2 = sorted_slots[i+1]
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
                t2 = t_indices[i+1]
                
                for room_id in lab_room_ids:
                    for slot_id in slot_ids:
                        next_slot = next((s2 for s1, s2 in consecutive_pairs if s1 == slot_id), None)
                        if next_slot is None:
                            model.add(x[(t1, slot_id, room_id)] == 0)
                        else:
                            model.add_implication(x[(t1, slot_id, room_id)], x[(t2, next_slot, room_id)])

    # ------------------------------------------------------------------
    # Constraint 7: Daily Subject Limit
    # ------------------------------------------------------------------
    slots_by_day = {}
    for slot in time_slots:
        slots_by_day.setdefault(slot.day, []).append(slot.id)

    for asgn in assignments:
        t_indices = asgn_tasks.get(asgn.id, [])
        for day_slots in slots_by_day.values():
            model.add(
                sum(x[(t_idx, slot_id, room_id)]
                    for t_idx in t_indices
                    for slot_id in day_slots
                    for room_id in room_ids) <= 2
            )

    # ------------------------------------------------------------------
    # Phase 6+ hook: add soft / AI constraints here
    # ------------------------------------------------------------------
    _add_soft_constraints(model, x, tasks, slot_ids, room_ids, constraints)

    # ------------------------------------------------------------------
    # Solve
    # ------------------------------------------------------------------
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 60.0  # hard timeout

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
            "OR-Tools determined there is no valid timetable satisfying all constraints. "
            "Check that enough time slots exist for the total periodsPerWeek across all assignments.",
        )

    # UNKNOWN / MODEL_INVALID / timeout
    return (
        "infeasible",
        [],
        f"Solver returned status '{solver.status_name(status)}'. "
        "This may indicate a timeout or an internal model error.",
    )


# ---------------------------------------------------------------------------
# Soft-constraint extension point
# ---------------------------------------------------------------------------

def _add_soft_constraints(
    model: cp_model.CpModel,
    x: Dict[Tuple[int, int, int], cp_model.IntVar],
    tasks: List[Dict],
    slot_ids: List[int],
    room_ids: List[int],
    constraints: Optional[SoftConstraints],
) -> None:
    """
    Phase 6+ hook for soft / AI-provided constraints.

    In Phase 1 this function intentionally does nothing.
    When implementing Phase 6, wire up:
      - avoidSlotIds  → penalise or forbid specific slots
      - avoidDays     → remove slots by day name
      - preferRoomIds → soft preference variables
      - maxDailyPeriodsPerTeacher → daily load balancing
    """
    pass
