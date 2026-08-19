"""
Phase 7B-5 Unit Test Suite: Faculty Availability Hard Constraints.

Test Matrix:
  1. Available teacher -> session accepted
  2. Hard unavailable slot -> session moved/rejected
  3. Unavailable second slot of a two-period session -> rejected
  4. All slots available for multi-period session -> accepted
  5. Whole-day blackout -> all slots on that day rejected
  6. Different teacher availability -> independent scheduling
  7. Faculty collision + availability interaction
  8. Explicit available rule (isAvailable=True) handled correctly
  9. No availability records -> teacher available by default
  10. teacherId=None -> unaffected by availability
  11. Soft rule (isSoft=True) does NOT cause hard rejection
  12. Combined expansion + solver integration test (Regression with Phase 7B-3 and 7B-4)
"""

from models import (
    TimeSlot,
    Classroom,
    DivisionModel,
    BatchModel,
    CombinedClassModel,
    FacultyAvailabilityModel,
    TeachingRequirementModel,
    SessionTypeModel,
)
from session_builder import (
    SchedulableSession,
    ContiguousBlock,
    is_block_available_for_faculty,
    expand_teaching_requirements,
)
from solver import solve_sessions


def create_standard_grid():
    """
    Creates standard time slots and candidate blocks:
      Slot 1: Monday 09:00-10:00 (Period 1)
      Slot 2: Monday 10:00-11:00 (Period 2)
      Slot 3: Monday 11:00-12:00 (Period 3)
      Slot 4: Wednesday 09:00-10:00 (Period 1)
    """
    slots = [
        TimeSlot(id=1, day="Monday", startTime="09:00", endTime="10:00", periodId=1),
        TimeSlot(id=2, day="Monday", startTime="10:00", endTime="11:00", periodId=2),
        TimeSlot(id=3, day="Monday", startTime="11:00", endTime="12:00", periodId=3),
        TimeSlot(id=4, day="Wednesday", startTime="09:00", endTime="10:00", periodId=1),
    ]

    block_p1 = ContiguousBlock(
        id="blk_mon_p1",
        day="Monday",
        startTime="09:00",
        endTime="10:00",
        durationPeriods=1,
        durationMinutes=60,
        timeSlotIds=[1],
    )
    block_p2 = ContiguousBlock(
        id="blk_mon_p2",
        day="Monday",
        startTime="10:00",
        endTime="11:00",
        durationPeriods=1,
        durationMinutes=60,
        timeSlotIds=[2],
    )
    block_p3 = ContiguousBlock(
        id="blk_mon_p3",
        day="Monday",
        startTime="11:00",
        endTime="12:00",
        durationPeriods=1,
        durationMinutes=60,
        timeSlotIds=[3],
    )
    block_wed_p1 = ContiguousBlock(
        id="blk_wed_p1",
        day="Wednesday",
        startTime="09:00",
        endTime="10:00",
        durationPeriods=1,
        durationMinutes=60,
        timeSlotIds=[4],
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

    return {
        "slots": slots,
        "blocks": {
            "p1": block_p1,
            "p2": block_p2,
            "p3": block_p3,
            "wed_p1": block_wed_p1,
            "2p_1_2": block_2p_1_2,
            "2p_2_3": block_2p_2_3,
        },
        "rooms": {
            "r1": room_1,
            "r2": room_2,
            "lab1": lab_1,
        },
    }


def test_1_available_teacher_accepted():
    print("Test 1: Available teacher -> session accepted...")
    g = create_standard_grid()
    session = SchedulableSession(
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

    status, entries, _ = solve_sessions(
        sessions=[session],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"]],
        faculty_availabilities=[],
    )
    assert status == "success"
    assert len(entries) == 1
    assert entries[0].timeSlotId == 1
    print("[PASS] Available teacher successfully scheduled.")


def test_2_hard_unavailable_slot_moved_or_rejected():
    print("\nTest 2: Hard unavailable slot -> session rejected when only that slot exists, or moved to free slot...")
    g = create_standard_grid()
    # Rule: Teacher 501 is HARD unavailable during Monday Slot 1 (09:00-10:00)
    rule_slot1_unavailable = FacultyAvailabilityModel(
        id=1,
        teacherId=501,
        day="Monday",
        timeSlotId=1,
        isAvailable=False,
        isSoft=False,
    )

    # Scenario A: Only candidate block is Slot 1 -> must be REJECTED (infeasible)
    session_only_slot1 = SchedulableSession(
        sessionId="s1_slot1_only",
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

    status_a, _, _ = solve_sessions(
        sessions=[session_only_slot1],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"]],
        faculty_availabilities=[rule_slot1_unavailable],
    )
    assert status_a == "infeasible"

    # Scenario B: Session has candidate blocks for Slot 1 and Slot 2 -> must be MOVED to Slot 2
    session_slots_1_and_2 = SchedulableSession(
        sessionId="s1_slots_1_and_2",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"], g["blocks"]["p2"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )

    status_b, entries_b, _ = solve_sessions(
        sessions=[session_slots_1_and_2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"]],
        faculty_availabilities=[rule_slot1_unavailable],
    )
    assert status_b == "success"
    assert len(entries_b) == 1
    assert entries_b[0].timeSlotId == 2  # Correctly moved away from blackout Slot 1!
    print("[PASS] Hard unavailable slot correctly rejected or moved to available alternative.")


def test_3_unavailable_second_slot_multi_period_rejected():
    print("\nTest 3: Unavailable second slot of a 2-period session -> REJECT...")
    g = create_standard_grid()
    # Teacher 501 is unavailable during Period 2 (Slot 2)
    rule_slot2_unavailable = FacultyAvailabilityModel(
        id=1,
        teacherId=501,
        day="Monday",
        timeSlotId=2,
        isAvailable=False,
        isSoft=False,
    )

    # 2-period practical requiring Slots [1, 2] (09:00-11:00)
    session_2p = SchedulableSession(
        sessionId="s_2p",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=501,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab1"]],
    )

    status, _, _ = solve_sessions(
        sessions=[session_2p],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["lab1"]],
        faculty_availabilities=[rule_slot2_unavailable],
    )
    assert status == "infeasible"
    print("[PASS] Multi-period candidate spanning an unavailable slot strictly rejected.")


def test_4_all_slots_available_multi_period_accepted():
    print("\nTest 4: All slots available for multi-period session -> ACCEPT...")
    g = create_standard_grid()
    # Teacher 501 is unavailable at Slot 3, but completely free for Slots [1, 2]
    rule_slot3_unavailable = FacultyAvailabilityModel(
        id=1,
        teacherId=501,
        day="Monday",
        timeSlotId=3,
        isAvailable=False,
        isSoft=False,
    )

    session_2p = SchedulableSession(
        sessionId="s_2p",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        teacherId=501,
        candidateBlocks=[g["blocks"]["2p_1_2"]],
        candidateClassrooms=[g["rooms"]["lab1"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[session_2p],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["lab1"]],
        faculty_availabilities=[rule_slot3_unavailable],
    )
    assert status == "success"
    assert len(entries) == 2
    assert {e.timeSlotId for e in entries} == {1, 2}
    print("[PASS] Multi-period session with all constituent slots free successfully scheduled.")


def test_5_whole_day_blackout_rejected():
    print("\nTest 5: Whole-day blackout -> all slots on that day rejected...")
    g = create_standard_grid()
    # Teacher 501 is unavailable for ALL of Wednesday (timeSlotId=None)
    rule_wednesday_blackout = FacultyAvailabilityModel(
        id=1,
        teacherId=501,
        day="Wednesday",
        timeSlotId=None,  # Whole-day blackout!
        isAvailable=False,
        isSoft=False,
    )

    # Session requesting Wednesday Period 1 (Slot 4)
    session_wed = SchedulableSession(
        sessionId="s_wed",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["wed_p1"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )

    status, _, _ = solve_sessions(
        sessions=[session_wed],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"]],
        faculty_availabilities=[rule_wednesday_blackout],
    )
    assert status == "infeasible"
    print("[PASS] Whole-day blackout rule (timeSlotId=None) successfully rejected all matching day slots.")


def test_6_different_teacher_availability_independent():
    print("\nTest 6: Different teacher availability -> independent scheduling...")
    g = create_standard_grid()
    # Teacher 501 is unavailable at Slot 1
    rule_t501 = FacultyAvailabilityModel(
        id=1,
        teacherId=501,
        day="Monday",
        timeSlotId=1,
        isAvailable=False,
        isSoft=False,
    )

    # Teacher 501 session (candidates Slot 1 and Slot 2) -> should go to Slot 2
    s_t501 = SchedulableSession(
        sessionId="s_t501",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=501,
        candidateBlocks=[g["blocks"]["p1"], g["blocks"]["p2"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )

    # Teacher 502 session (candidate Slot 1) -> Teacher 502 is FREE at Slot 1
    s_t502 = SchedulableSession(
        sessionId="s_t502",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=2,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=502,
        candidateBlocks=[g["blocks"]["p1"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[s_t501, s_t502],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
        faculty_availabilities=[rule_t501],
    )
    assert status == "success"
    assert len(entries) == 2

    # Teacher 502 at Slot 1, Teacher 501 at Slot 2
    t501_entry = next(e for e in entries if e.teacherId == 501)
    t502_entry = next(e for e in entries if e.teacherId == 502)
    assert t501_entry.timeSlotId == 2
    assert t502_entry.timeSlotId == 1
    print("[PASS] Independent teacher availabilities correctly resolved.")


def test_7_faculty_collision_and_availability_interaction():
    print("\nTest 7: Faculty collision + availability interaction...")
    g = create_standard_grid()
    # Teacher 501 is unavailable at Slot 1
    rule_t501_slot1 = FacultyAvailabilityModel(
        id=1,
        teacherId=501,
        day="Monday",
        timeSlotId=1,
        isAvailable=False,
        isSoft=False,
    )

    # Teacher 501 has TWO classes. Candidates for both: Slot 1, Slot 2, Slot 3
    # Because Slot 1 is blacked out by availability, the 2 sessions must be assigned to Slot 2 and Slot 3 without collision!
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
        candidateBlocks=[g["blocks"]["p1"], g["blocks"]["p2"], g["blocks"]["p3"]],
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
        candidateBlocks=[g["blocks"]["p1"], g["blocks"]["p2"], g["blocks"]["p3"]],
        candidateClassrooms=[g["rooms"]["r2"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[s1, s2],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"], g["rooms"]["r2"]],
        faculty_availabilities=[rule_t501_slot1],
    )
    assert status == "success"
    assert len(entries) == 2
    scheduled_slots = {e.timeSlotId for e in entries}
    # Both assigned strictly to {2, 3} avoiding blackout Slot 1 and avoiding double-booking!
    assert scheduled_slots == {2, 3}
    print("[PASS] Availability and collision constraints interacted perfectly.")


def test_8_explicit_available_rule():
    print("\nTest 8: Explicit available rule (isAvailable=True) handled correctly...")
    g = create_standard_grid()
    # Explicit available declaration: Teacher 501 is AVAILABLE at Slot 1
    rule_available = FacultyAvailabilityModel(
        id=1,
        teacherId=501,
        day="Monday",
        timeSlotId=1,
        isAvailable=True,
        isSoft=False,
    )

    session = SchedulableSession(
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

    status, entries, _ = solve_sessions(
        sessions=[session],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"]],
        faculty_availabilities=[rule_available],
    )
    assert status == "success"
    assert len(entries) == 1
    assert entries[0].timeSlotId == 1
    print("[PASS] Explicit isAvailable=True declaration did not false-positive blackout.")


def test_9_no_availability_records_default_available():
    print("\nTest 9: No availability records -> teacher available by default...")
    g = create_standard_grid()
    session = SchedulableSession(
        sessionId="s1",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        teacherId=999,  # No rules in DB
        candidateBlocks=[g["blocks"]["p1"], g["blocks"]["p2"], g["blocks"]["p3"]],
        candidateClassrooms=[g["rooms"]["r1"]],
    )

    status, entries, _ = solve_sessions(
        sessions=[session],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"]],
        faculty_availabilities=[],
    )
    assert status == "success"
    assert len(entries) == 1
    print("[PASS] Unconfigured teacher treated as available by default.")


def test_10_unassigned_teacher_id_none_unaffected():
    print("\nTest 10: teacherId=None -> unaffected by availability...")
    g = create_standard_grid()
    # Blackout on Slot 1 for Teacher 501
    rule_t501 = FacultyAvailabilityModel(
        id=1,
        teacherId=501,
        day="Monday",
        timeSlotId=1,
        isAvailable=False,
        isSoft=False,
    )

    # Session with teacherId=None at Slot 1
    session_unassigned = SchedulableSession(
        sessionId="s_none",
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

    status, entries, _ = solve_sessions(
        sessions=[session_unassigned],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"]],
        faculty_availabilities=[rule_t501],
    )
    assert status == "success"
    assert len(entries) == 1
    assert entries[0].timeSlotId == 1
    print("[PASS] teacherId=None session scheduled without availability interference.")


def test_11_soft_rule_does_not_cause_hard_rejection():
    print("\nTest 11: Soft rule (isSoft=True) does NOT cause hard rejection...")
    g = create_standard_grid()
    # Soft preference: Teacher 501 prefers not to teach at Slot 1, but is NOT hard unavailable
    rule_soft = FacultyAvailabilityModel(
        id=1,
        teacherId=501,
        day="Monday",
        timeSlotId=1,
        isAvailable=False,
        isSoft=True,  # SOFT!
    )

    # Session with ONLY Slot 1 available
    session = SchedulableSession(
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

    status, entries, _ = solve_sessions(
        sessions=[session],
        time_slots=g["slots"],
        classrooms=[g["rooms"]["r1"]],
        faculty_availabilities=[rule_soft],
    )
    # Must SUCCEED because soft preference does not create hard infeasibility
    assert status == "success"
    assert len(entries) == 1
    assert entries[0].timeSlotId == 1
    print("[PASS] Soft preference isSoft=True did not cause hard rejection.")


def test_12_combined_expansion_and_solver_regression():
    print("\nTest 12: Combined expansion + solver integration test (Regression)...")
    g = create_standard_grid()

    session_types = [
        SessionTypeModel(id=1, name="Lecture", code="LEC", durationMinutes=60),
        SessionTypeModel(id=2, name="Practical", code="PRAC", durationMinutes=120),
    ]

    divisions = [
        DivisionModel(
            id=1,
            name="IT Div A",
            academicYearId=1,
            academicLevelId=2,
            batches=[BatchModel(id=101, name="Batch A1", divisionId=1, isActive=True)],
        ),
    ]

    # Requirement for Teacher 501: 2-period practical
    req = TeachingRequirementModel(
        id=501,
        subjectId=101,
        divisionId=1,
        sessionTypeId=2,
        sessionsPerWeek=1,
        durationMinutes=120,
        batchRequired=True,
        teacherId=501,
        isActive=True,
    )

    # Blackout: Teacher 501 is unavailable at Monday Slot 1 (09:00-10:00)
    rule_slot1_unavailable = FacultyAvailabilityModel(
        id=1,
        teacherId=501,
        day="Monday",
        timeSlotId=1,
        isAvailable=False,
        isSoft=False,
    )

    # 1. Expand requirements with availability filtering
    sessions = expand_teaching_requirements(
        requirements=[req],
        session_types=session_types,
        divisions=divisions,
        batches=[],
        combined_classes=[],
        schedule_profiles=[],
        time_slots=g["slots"],
        breaks=[],
        classrooms=[g["rooms"]["lab1"]],
        faculty_availabilities=[rule_slot1_unavailable],
    )

    assert len(sessions) == 1
    # Candidate block spanning [1, 2] (09:00-11:00) MUST be filtered out because Slot 1 is blacked out!
    # Only candidate block spanning [2, 3] (10:00-12:00) should remain!
    candidate_slot_lists = [b.timeSlotIds for b in sessions[0].candidateBlocks]
    assert [1, 2] not in candidate_slot_lists
    assert [2, 3] in candidate_slot_lists

    # 2. Solve sessions
    status, entries, _ = solve_sessions(
        sessions=sessions,
        time_slots=g["slots"],
        classrooms=[g["rooms"]["lab1"]],
        divisions=divisions,
        faculty_availabilities=[rule_slot1_unavailable],
    )

    assert status == "success"
    assert len(entries) == 2
    assert {e.timeSlotId for e in entries} == {2, 3}
    print("[PASS] Full expansion-to-solver pipeline correctly filtered blackout blocks and solved remaining slot window.")


if __name__ == "__main__":
    test_1_available_teacher_accepted()
    test_2_hard_unavailable_slot_moved_or_rejected()
    test_3_unavailable_second_slot_multi_period_rejected()
    test_4_all_slots_available_multi_period_accepted()
    test_5_whole_day_blackout_rejected()
    test_6_different_teacher_availability_independent()
    test_7_faculty_collision_and_availability_interaction()
    test_8_explicit_available_rule()
    test_9_no_availability_records_default_available()
    test_10_unassigned_teacher_id_none_unaffected()
    test_11_soft_rule_does_not_cause_hard_rejection()
    test_12_combined_expansion_and_solver_regression()
    print("\n=======================================================")
    print("ALL PHASE 7B-5 FACULTY AVAILABILITY TESTS PASSED!")
    print("=======================================================")
