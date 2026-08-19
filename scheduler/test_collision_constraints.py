"""
Phase 7B-4 Unit Test Suite: Faculty, Division & Batch Collision Hard Constraints.

Test Matrix:
  [Faculty]
  1. Same faculty + same time -> REJECT
  2. Same faculty + different time -> ACCEPT
  3. Same faculty + overlapping multi-period sessions -> REJECT
  4. Same faculty + different rooms + same time -> REJECT

  [Division]
  5. Same division + same time -> REJECT
  6. Same division + different time -> ACCEPT
  7. Same division + overlapping multi-period sessions -> REJECT

  [Batch]
  8. Same batch + same time -> REJECT
  9. Same batch + overlapping multi-period sessions -> REJECT
  10. Different batches of same division + same time -> ACCEPT

  [Division / Batch Hierarchy]
  11. Whole division lecture + Batch A1 practical overlapping -> REJECT
  12. Whole division lecture + Batch A1 practical at different times -> ACCEPT

  [Combined Classes]
  13. Combined class with all participating divisions free -> ACCEPT
  14. Combined class + conflicting participating division -> REJECT
  15. Combined class + conflicting batch from participating division -> REJECT
  16. Combined class + unrelated division -> ACCEPT

  [Other & Integration]
  17. Unassigned teacherId=None sessions do not collide with each other because of None
  18. Full interaction test (Faculty + Division + Batch + Combined class + Room + Multi-period)
"""

from models import (
    TimeSlot,
    Classroom,
    DivisionModel,
    BatchModel,
    CombinedClassModel,
)
from session_builder import SchedulableSession, ContiguousBlock
from solver import solve_sessions


def create_standard_grid():
    """
    Creates standard time slots and candidate blocks:
      Slot 1: Monday 09:00-10:00 (Period 1)
      Slot 2: Monday 10:00-11:00 (Period 2)
      Slot 3: Monday 11:00-12:00 (Period 3)
      Slot 4: Monday 13:00-14:00 (Period 4)
    """
    slots = [
        TimeSlot(id=1, day="Monday", startTime="09:00", endTime="10:00", periodId=1),
        TimeSlot(id=2, day="Monday", startTime="10:00", endTime="11:00", periodId=2),
        TimeSlot(id=3, day="Monday", startTime="11:00", endTime="12:00", periodId=3),
        TimeSlot(id=4, day="Monday", startTime="13:00", endTime="14:00", periodId=4),
    ]

    block_p1 = ContiguousBlock(
        id="blk_p1",
        day="Monday",
        startTime="09:00",
        endTime="10:00",
        durationPeriods=1,
        durationMinutes=60,
        timeSlotIds=[1],
    )
    block_p2 = ContiguousBlock(
        id="blk_p2",
        day="Monday",
        startTime="10:00",
        endTime="11:00",
        durationPeriods=1,
        durationMinutes=60,
        timeSlotIds=[2],
    )
    block_p3 = ContiguousBlock(
        id="blk_p3",
        day="Monday",
        startTime="11:00",
        endTime="12:00",
        durationPeriods=1,
        durationMinutes=60,
        timeSlotIds=[3],
    )
    block_2p_1_2 = ContiguousBlock(
        id="blk_2p_1_2",
        day="Monday",
        startTime="09:00",
        endTime="11:00",
        durationPeriods=2,
        durationMinutes=120,
        timeSlotIds=[1, 2],
    )
    block_2p_2_3 = ContiguousBlock(
        id="blk_2p_2_3",
        day="Monday",
        startTime="10:00",
        endTime="12:00",
        durationPeriods=2,
        durationMinutes=120,
        timeSlotIds=[2, 3],
    )

    room_1 = Classroom(id=101, name="Room 101", capacity=60, type="CLASSROOM", isActive=True)
    room_2 = Classroom(id=102, name="Room 102", capacity=60, type="CLASSROOM", isActive=True)
    lab_1 = Classroom(id=201, name="Lab 201", capacity=30, type="LAB", isActive=True)
    lab_2 = Classroom(id=202, name="Lab 202", capacity=30, type="LAB", isActive=True)

    return {
        "slots": slots,
        "blocks": {
            "p1": block_p1,
            "p2": block_p2,
            "p3": block_p3,
            "2p_1_2": block_2p_1_2,
            "2p_2_3": block_2p_2_3,
        },
        "rooms": {
            "r1": room_1,
            "r2": room_2,
            "lab1": lab_1,
            "lab2": lab_2,
        },
    }


# ---------------------------------------------------------------------------
# Faculty Collision Tests (1-4)
# ---------------------------------------------------------------------------

def test_1_same_faculty_same_time_rejected():
    print("Test 1: Same faculty + same time -> REJECT...")
    g = create_standard_grid()
    # Both sessions have Teacher 501 and only 1 candidate slot (Period 1)
    s1 = SchedulableSession(
        sessionId="s1",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    s2 = SchedulableSession(
        sessionId="s2",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=2,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
    )
    assert status == "infeasible"
    print("[PASS] Same faculty competing for the same time slot strictly rejected.")


def test_2_same_faculty_different_time_accepted():
    print("\nTest 2: Same faculty + different time -> ACCEPT...")
    g = create_standard_grid()
    s1 = SchedulableSession(
        sessionId="s1",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    s2 = SchedulableSession(
        sessionId="s2",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=2,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p2"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
    )
    assert status == "success"
    assert len(entries) == 2
    assert {e.timeSlotId for e in entries} == {1, 2}
    print("[PASS] Same faculty scheduled at non-overlapping periods successfully accepted.")


def test_3_same_faculty_overlapping_multi_period_rejected():
    print("\nTest 3: Same faculty + overlapping multi-period sessions -> REJECT...")
    g = create_standard_grid()
    # s1 is 2 periods (09:00-11:00, slots [1, 2])
    s1 = SchedulableSession(
        sessionId="s1_2p",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=501,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    # s2 is 1 period (10:00-11:00, slot [2]) - overlaps with 2nd period of s1!
    s2 = SchedulableSession(
        sessionId="s2_1p",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=2,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p2"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    status, _, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
    )
    assert status == "infeasible"
    print("[PASS] Faculty overlap on partial multi-period window strictly rejected.")


def test_4_same_faculty_different_rooms_same_time_rejected():
    print("\nTest 4: Same faculty + different rooms + same time -> REJECT...")
    g = create_standard_grid()
    s1 = SchedulableSession(
        sessionId="s1",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    s2 = SchedulableSession(
        sessionId="s2",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=2,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r2"]],  # Different room!
    )

    status, _, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
    )
    assert status == "infeasible"
    print("[PASS] Different rooms did not allow simultaneous faculty double-booking.")


# ---------------------------------------------------------------------------
# Division Collision Tests (5-7)
# ---------------------------------------------------------------------------

def test_5_same_division_same_time_rejected():
    print("\nTest 5: Same division + same time -> REJECT...")
    g = create_standard_grid()
    # Both sessions belong to Division 1 with different teachers and different rooms
    s1 = SchedulableSession(
        sessionId="s1",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    s2 = SchedulableSession(
        sessionId="s2",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=502,  # Different teacher
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r2"]],  # Different room
    )

    status, _, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
    )
    assert status == "infeasible"
    print("[PASS] Same student division attending two sessions simultaneously rejected.")


def test_6_same_division_different_time_accepted():
    print("\nTest 6: Same division + different time -> ACCEPT...")
    g = create_standard_grid()
    s1 = SchedulableSession(
        sessionId="s1",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    s2 = SchedulableSession(
        sessionId="s2",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=502,
        candidateBlocks=[g["blocks"]["p2"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
    )
    assert status == "success"
    assert len(entries) == 2
    print("[PASS] Same division at different time slots successfully scheduled.")


def test_7_same_division_overlapping_multi_period_rejected():
    print("\nTest 7: Same division + overlapping multi-period sessions -> REJECT...")
    g = create_standard_grid()
    # s1 is 2 periods (09:00-11:00, slots [1, 2])
    s1 = SchedulableSession(
        sessionId="s1_2p",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=501,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    # s2 is 1 period (10:00-11:00, slot [2])
    s2 = SchedulableSession(
        sessionId="s2_1p",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=502,
        candidateBlocks=[g["blocks"]["p2"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    status, _, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
    )
    assert status == "infeasible"
    print("[PASS] Same division multi-period overlap strictly rejected.")


# ---------------------------------------------------------------------------
# Batch Collision Tests (8-10)
# ---------------------------------------------------------------------------

def test_8_same_batch_same_time_rejected():
    print("\nTest 8: Same batch + same time -> REJECT...")
    g = create_standard_grid()
    # Both sessions belong to Batch A1 (id=101)
    s1 = SchedulableSession(
        sessionId="s1",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        batchId=101,
        batchName="Batch A1",
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=501,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab1"]],
    )
    s2 = SchedulableSession(
        sessionId="s2",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=1,
        batchId=101,
        batchName="Batch A1",
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=502,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab2"]],
    )

    status, _, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["lab1"], g["rooms"]["lab2"]],
    )
    assert status == "infeasible"
    print("[PASS] Same practical batch attending two parallel labs strictly rejected.")


def test_9_same_batch_overlapping_multi_period_rejected():
    print("\nTest 9: Same batch + overlapping multi-period sessions -> REJECT...")
    g = create_standard_grid()
    # s1 is 2 periods: slots [1, 2]
    s1 = SchedulableSession(
        sessionId="s1",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        batchId=101,
        batchName="Batch A1",
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=501,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab1"]],
    )
    # s2 is 2 periods: slots [2, 3] (overlaps at slot 2!)
    s2 = SchedulableSession(
        sessionId="s2",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=1,
        batchId=101,
        batchName="Batch A1",
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=502,
        candidateBlocks=[g["blocks"]["2p_2_3"]],
        candidateClassrooms=[g["rooms"]["lab2"]],
    )

    status, _, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["lab1"], g["rooms"]["lab2"]],
    )
    assert status == "infeasible"
    print("[PASS] Same batch staggered multi-period overlap strictly rejected.")


def test_10_different_batches_same_division_same_time_accepted():
    print("\nTest 10: Different batches of same division + same time -> ACCEPT...")
    g = create_standard_grid()
    # Batch A1 (id=101) in Lab 1 with Teacher 501
    s1 = SchedulableSession(
        sessionId="s1_b1",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        batchId=101,
        batchName="Batch A1",
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=501,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab1"]],
    )
    # Batch A2 (id=102) in Lab 2 with Teacher 502
    s2 = SchedulableSession(
        sessionId="s2_b2",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=1,
        batchId=102,
        batchName="Batch A2",
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=502,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab2"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["lab1"], g["rooms"]["lab2"]],
    )
    assert status == "success"
    assert len(entries) == 4  # 2 entries per 2-period session
    # Verify entries have correct batch assignments
    b_ids = {e.batchId for e in entries}
    assert b_ids == {101, 102}
    print("[PASS] Parallel practicals for different batches of the same division successfully scheduled.")


# ---------------------------------------------------------------------------
# Division / Batch Hierarchy Tests (11-12)
# ---------------------------------------------------------------------------

def test_11_whole_division_lecture_and_batch_practical_overlapping_rejected():
    print("\nTest 11: Whole division lecture + Batch A1 practical overlapping -> REJECT...")
    g = create_standard_grid()
    divisions = [
        DivisionModel(
            id=1,
            name="Division 3A",
            academicYearId=1,
            academicLevelId=3,
            enrollment=60,
            batches=[
                BatchModel(id=101, name="Batch A1", divisionId=1, isActive=True),
                BatchModel(id=102, name="Batch A2", divisionId=1, isActive=True),
            ],
        )
    ]

    # Whole-division lecture for Division 1 at slot 1 (09:00-10:00)
    s_lecture = SchedulableSession(
        sessionId="s_lec",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        batchId=None,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    # Batch A1 practical spanning slots [1, 2] (09:00-11:00)
    s_prac = SchedulableSession(
        sessionId="s_prac_b1",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=1,
        batchId=101,
        batchName="Batch A1",
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=502,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab1"]],
    )

    status, _, _ = solve_sessions(
        sessions=[s_lecture, s_prac],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["lab1"]],
        divisions=divisions,
    )
    assert status == "infeasible"
    print("[PASS] Whole division lecture overlapping with constituent batch practical strictly rejected.")


def test_12_whole_division_lecture_and_batch_practical_different_times_accepted():
    print("\nTest 12: Whole division lecture + Batch A1 practical at different times -> ACCEPT...")
    g = create_standard_grid()
    divisions = [
        DivisionModel(
            id=1,
            name="Division 3A",
            academicYearId=1,
            academicLevelId=3,
            enrollment=60,
            batches=[
                BatchModel(id=101, name="Batch A1", divisionId=1, isActive=True),
                BatchModel(id=102, name="Batch A2", divisionId=1, isActive=True),
            ],
        )
    ]

    # Practical during Period 1 & 2 (09:00-11:00, slots [1, 2])
    s_prac = SchedulableSession(
        sessionId="s_prac_b1",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=1,
        batchId=101,
        batchName="Batch A1",
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=502,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab1"]],
    )
    # Whole-division lecture during Period 3 (11:00-12:00, slot [3])
    s_lecture = SchedulableSession(
        sessionId="s_lec",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        batchId=None,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p3"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[s_lecture, s_prac],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["lab1"]],
        divisions=divisions,
    )
    assert status == "success"
    assert len(entries) == 3
    print("[PASS] Whole division lecture and batch practical at distinct non-overlapping times successfully accepted.")


# ---------------------------------------------------------------------------
# Combined Class Tests (13-16)
# ---------------------------------------------------------------------------

def test_13_combined_class_all_divisions_free_accepted():
    print("\nTest 13: Combined class with all participating divisions free -> ACCEPT...")
    g = create_standard_grid()
    # Combined Class involving Division 1 and Division 2
    s_cc = SchedulableSession(
        sessionId="s_cc_1",
        requirementId=10,
        subjectId=301,
        sessionIndex=1,
        combinedClassId=5,
        participatingDivisionIds=[1, 2],
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[s_cc],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"]],
    )
    assert status == "success"
    assert len(entries) == 1
    assert entries[0].combinedClassId == 5
    assert entries[0].isCombinedClass is True
    print("[PASS] Combined class with all participating cohorts available successfully scheduled.")


def test_14_combined_class_conflicting_participating_division_rejected():
    print("\nTest 14: Combined class + conflicting participating division -> REJECT...")
    g = create_standard_grid()
    # Combined Class involving Division 1 and Division 2 at Period 1 (09:00-10:00)
    s_cc = SchedulableSession(
        sessionId="s_cc_1",
        requirementId=10,
        subjectId=301,
        sessionIndex=1,
        combinedClassId=5,
        participatingDivisionIds=[1, 2],
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    # Division 2 independent lecture at Period 1 (09:00-10:00)
    s_div2 = SchedulableSession(
        sessionId="s_div2",
        requirementId=20,
        subjectId=302,
        sessionIndex=1,
        divisionId=2,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=502,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    status, _, _ = solve_sessions(
        sessions=[s_cc, s_div2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
    )
    assert status == "infeasible"
    print("[PASS] Combined class colliding with one of its participating divisions strictly rejected.")


def test_15_combined_class_conflicting_batch_from_participating_division_rejected():
    print("\nTest 15: Combined class + conflicting batch from participating division -> REJECT...")
    g = create_standard_grid()
    divisions = [
        DivisionModel(
            id=1,
            name="IT Div A",
            academicYearId=1,
            academicLevelId=2,
            batches=[BatchModel(id=101, name="Batch A1", divisionId=1, isActive=True)],
        ),
        DivisionModel(id=2, name="Chemical Div A", academicYearId=1, academicLevelId=2),
    ]

    # Combined Class involving Div 1 and Div 2 at Period 1 (09:00-10:00)
    s_cc = SchedulableSession(
        sessionId="s_cc_1",
        requirementId=10,
        subjectId=301,
        sessionIndex=1,
        combinedClassId=5,
        participatingDivisionIds=[1, 2],
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    # Batch A1 (part of Div 1) practical at Period 1 & 2 (09:00-11:00)
    s_batch_a1 = SchedulableSession(
        sessionId="s_b1",
        requirementId=30,
        subjectId=303,
        sessionIndex=1,
        divisionId=1,
        batchId=101,
        batchName="Batch A1",
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=503,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab1"]],
    )

    status, _, _ = solve_sessions(
        sessions=[s_cc, s_batch_a1],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["lab1"]],
        divisions=divisions,
    )
    assert status == "infeasible"
    print("[PASS] Combined class colliding with a constituent batch practical strictly rejected.")


def test_16_combined_class_unrelated_division_accepted():
    print("\nTest 16: Combined class + unrelated division -> ACCEPT...")
    g = create_standard_grid()
    # Combined Class involving Div 1 (IT) and Div 2 (Chemical) at Period 1
    s_cc = SchedulableSession(
        sessionId="s_cc_1",
        requirementId=10,
        subjectId=301,
        sessionIndex=1,
        combinedClassId=5,
        participatingDivisionIds=[1, 2],
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    # Unrelated Division 3 (Mechanical) lecture at Period 1
    s_div3 = SchedulableSession(
        sessionId="s_div3",
        requirementId=40,
        subjectId=304,
        sessionIndex=1,
        divisionId=3,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=502,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[s_cc, s_div3],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
    )
    assert status == "success"
    assert len(entries) == 2
    print("[PASS] Unrelated division successfully scheduled simultaneously with combined class.")


# ---------------------------------------------------------------------------
# Unassigned Faculty & Full Interaction Tests (17-18)
# ---------------------------------------------------------------------------

def test_17_unassigned_teacher_id_none_do_not_collide():
    print("\nTest 17: Unassigned teacherId=None sessions do NOT collide because of None...")
    g = create_standard_grid()
    # Two sessions for different divisions with teacherId=None at the same time
    s1 = SchedulableSession(
        sessionId="s1_unassigned",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=None,  # Unassigned!
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )
    s2 = SchedulableSession(
        sessionId="s2_unassigned",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=2,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=None,  # Unassigned!
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
    )
    assert status == "success"
    assert len(entries) == 2
    print("[PASS] Multiple teacherId=None sessions did not false-positive collide with each other.")


def test_18_full_multi_entity_interaction():
    print("\nTest 18: Full Interaction (Faculty + Division + Batch + Combined class + Room + Multi-period)...")
    g = create_standard_grid()

    divisions = [
        DivisionModel(
            id=1,
            name="IT Div A",
            academicYearId=1,
            academicLevelId=2,
            batches=[
                BatchModel(id=101, name="Batch A1", divisionId=1, isActive=True),
                BatchModel(id=102, name="Batch A2", divisionId=1, isActive=True),
            ],
        ),
        DivisionModel(id=2, name="Chem Div A", academicYearId=1, academicLevelId=2),
        DivisionModel(id=3, name="Mech Div A", academicYearId=1, academicLevelId=2),
    ]

    # Session 1: Combined class (Div 1 + Div 2) with Teacher 501 in Room 101 at Period 3 (11:00-12:00)
    s_cc = SchedulableSession(
        sessionId="s_cc",
        requirementId=1,
        subjectId=100,
        sessionIndex=1,
        combinedClassId=10,
        participatingDivisionIds=[1, 2],
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p3"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )

    # Session 2: Parallel batch practical A1 in Lab 1 (Teacher 502) at Period 1 & 2 (09:00-11:00)
    s_b1 = SchedulableSession(
        sessionId="s_b1",
        requirementId=2,
        subjectId=200,
        sessionIndex=1,
        divisionId=1,
        batchId=101,
        batchName="Batch A1",
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=502,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab1"]],
    )

    # Session 3: Parallel batch practical A2 in Lab 2 (Teacher 503) at Period 1 & 2 (09:00-11:00)
    s_b2 = SchedulableSession(
        sessionId="s_b2",
        requirementId=3,
        subjectId=201,
        sessionIndex=1,
        divisionId=1,
        batchId=102,
        batchName="Batch A2",
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=503,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab2"]],
    )

    # Session 4: Unrelated Div 3 lecture in Room 102 (Teacher 504) at Period 1 (09:00-10:00)
    s_div3 = SchedulableSession(
        sessionId="s_div3",
        requirementId=4,
        subjectId=300,
        sessionIndex=1,
        divisionId=3,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=504,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    # Session 5: Teacher 501 teaching Div 3 in Room 102 at Period 2 (10:00-11:00) (Free after Period 2, before CC at Period 3!)
    s_t501_div3 = SchedulableSession(
        sessionId="s_t501_div3",
        requirementId=5,
        subjectId=301,
        sessionIndex=1,
        divisionId=3,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p2"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[s_cc, s_b1, s_b2, s_div3, s_t501_div3],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"], g["rooms"]["lab1"], g["rooms"]["lab2"]],
        divisions=divisions,
    )

    assert status == "success"
    # Total entries: 1 (s_cc) + 2 (s_b1) + 2 (s_b2) + 1 (s_div3) + 1 (s_t501_div3) = 7
    assert len(entries) == 7

    # Verify Teacher 501 was scheduled at Period 2 and Period 3 without collision
    t501_slots = {e.timeSlotId for e in entries if e.teacherId == 501}
    assert t501_slots == {2, 3}

    # Verify Parallel Batches A1 & A2 both occupied slots {1, 2} in separate labs
    b1_slots = {e.timeSlotId for e in entries if e.batchId == 101}
    b2_slots = {e.timeSlotId for e in entries if e.batchId == 102}
    assert b1_slots == {1, 2}
    assert b2_slots == {1, 2}

    print("[PASS] Full complex multi-entity interaction timetable resolved optimally.")


if __name__ == "__main__":
    test_1_same_faculty_same_time_rejected()
    test_2_same_faculty_different_time_accepted()
    test_3_same_faculty_overlapping_multi_period_rejected()
    test_4_same_faculty_different_rooms_same_time_rejected()
    test_5_same_division_same_time_rejected()
    test_6_same_division_different_time_accepted()
    test_7_same_division_overlapping_multi_period_rejected()
    test_8_same_batch_same_time_rejected()
    test_9_same_batch_overlapping_multi_period_rejected()
    test_10_different_batches_same_division_same_time_accepted()
    test_11_whole_division_lecture_and_batch_practical_overlapping_rejected()
    test_12_whole_division_lecture_and_batch_practical_different_times_accepted()
    test_13_combined_class_all_divisions_free_accepted()
    test_14_combined_class_conflicting_participating_division_rejected()
    test_15_combined_class_conflicting_batch_from_participating_division_rejected()
    test_16_combined_class_unrelated_division_accepted()
    test_17_unassigned_teacher_id_none_do_not_collide()
    test_18_full_multi_entity_interaction()
    print("\n=======================================================")
    print("ALL PHASE 7B-4 COLLISION CONSTRAINT TESTS PASSED!")
    print("=======================================================")
