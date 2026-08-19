"""
Phase 7B-3 Unit Tests: Resource & Classroom Hard Constraints.

Tests:
  1. Insufficient capacity -> rejected
  2. Missing required capability -> rejected
  3. Wrong resource type -> rejected
  4. Inactive room -> rejected
  5. Valid lab -> accepted
  6. Two sessions cannot occupy the same room at overlapping periods (Solver non-overlap)
  7. Combined-class capacity calculation (sum of participating divisions)
  8. Preferred capability does not make a room invalid (Soft metadata)
"""

from models import (
    TeachingRequirementModel,
    SessionTypeModel,
    DivisionModel,
    BatchModel,
    CombinedClassModel,
    TimeSlot,
    Classroom,
    ResourceRequirementModel,
    ScheduleBreakModel,
)
from session_builder import (
    SchedulableSession,
    ContiguousBlock,
    calculate_session_required_capacity,
    filter_valid_classrooms_for_session,
    expand_teaching_requirements,
)
from solver import solve_sessions


def test_insufficient_capacity_rejection():
    print("Testing Insufficient Capacity Rejection...")
    division = DivisionModel(
        id=1,
        name="IT Div A",
        academicYearId=1,
        academicLevelId=2,
        enrollment=60,
    )

    session = SchedulableSession(
        sessionId="s_test_1",
        requirementId=101,
        subjectId=201,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
    )

    req_capacity = calculate_session_required_capacity(session, divisions=[division])
    assert req_capacity == 60

    room_small = Classroom(id=1, name="Small Room", capacity=40, type="CLASSROOM", isActive=True)
    room_large = Classroom(id=2, name="Large Room", capacity=70, type="CLASSROOM", isActive=True)

    valid_rooms, _ = filter_valid_classrooms_for_session(session, [room_small, room_large], req_capacity)
    valid_ids = [r.id for r in valid_rooms]

    assert 1 not in valid_ids  # Small room rejected
    assert 2 in valid_ids      # Large room accepted
    print("[PASS] Insufficient capacity room (cap=40 < 60) strictly rejected.")


def test_missing_required_capability_rejection():
    print("\nTesting Missing Required Capability Rejection...")
    session = SchedulableSession(
        sessionId="s_test_2",
        requirementId=102,
        subjectId=202,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        resourceRequirements=[
            ResourceRequirementModel(
                resourceType="LAB",
                requiredCapabilities=["GPU Workstations", "Computers"],
            )
        ],
    )

    room_missing_gpu = Classroom(
        id=1,
        name="Lab Without GPU",
        capacity=50,
        type="LAB",
        capabilities=["Computers", "Projector"],
        isActive=True,
    )
    room_with_gpu = Classroom(
        id=2,
        name="AI Lab",
        capacity=50,
        type="LAB",
        capabilities=["GPU Workstations", "Computers"],
        isActive=True,
    )

    valid_rooms, _ = filter_valid_classrooms_for_session(session, [room_missing_gpu, room_with_gpu], required_capacity=30)
    valid_ids = [r.id for r in valid_rooms]

    assert 1 not in valid_ids  # Missing GPU -> rejected
    assert 2 in valid_ids      # Has GPU + Computers -> accepted
    print("[PASS] Room missing required capability 'GPU Workstations' strictly rejected.")


def test_wrong_resource_type_rejection():
    print("\nTesting Wrong Resource Type Rejection...")
    session = SchedulableSession(
        sessionId="s_test_3",
        requirementId=103,
        subjectId=203,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        resourceRequirements=[
            ResourceRequirementModel(
                resourceType="LAB",
            )
        ],
    )

    room_classroom = Classroom(id=1, name="Lecture Hall", capacity=80, type="CLASSROOM", isActive=True)
    room_lab = Classroom(id=2, name="Hardware Lab", capacity=40, type="LAB", isActive=True)

    valid_rooms, _ = filter_valid_classrooms_for_session(session, [room_classroom, room_lab], required_capacity=30)
    valid_ids = [r.id for r in valid_rooms]

    assert 1 not in valid_ids  # CLASSROOM != LAB -> rejected
    assert 2 in valid_ids      # LAB == LAB -> accepted
    print("[PASS] Room with wrong resource type 'CLASSROOM' (expected 'LAB') strictly rejected.")


def test_inactive_room_rejection():
    print("\nTesting Inactive Room Rejection...")
    session = SchedulableSession(
        sessionId="s_test_4",
        requirementId=104,
        subjectId=204,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
    )

    room_inactive = Classroom(id=1, name="Under Renovation", capacity=100, type="CLASSROOM", isActive=False)
    room_active = Classroom(id=2, name="Active Hall", capacity=100, type="CLASSROOM", isActive=True)

    valid_rooms, _ = filter_valid_classrooms_for_session(session, [room_inactive, room_active], required_capacity=50)
    valid_ids = [r.id for r in valid_rooms]

    assert 1 not in valid_ids  # Inactive -> rejected
    assert 2 in valid_ids      # Active -> accepted
    print("[PASS] Inactive room strictly rejected.")


def test_valid_lab_accepted():
    print("\nTesting Valid Lab Accepted with Full Spec...")
    session = SchedulableSession(
        sessionId="s_test_5",
        requirementId=105,
        subjectId=205,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        resourceRequirements=[
            ResourceRequirementModel(
                resourceType="LAB",
                minimumCapacity=25,
                requiredCapabilities=["Computers", "Projector"],
            )
        ],
    )

    valid_lab = Classroom(
        id=10,
        name="Software Eng Lab",
        capacity=35,
        type="LAB",
        capabilities=["Computers", "Projector", "Smart Board"],
        isActive=True,
    )

    valid_rooms, _ = filter_valid_classrooms_for_session(session, [valid_lab], required_capacity=25)
    assert len(valid_rooms) == 1
    assert valid_rooms[0].id == 10
    print("[PASS] Valid matching lab accepted.")


def test_combined_class_capacity_calculation():
    print("\nTesting Combined-Class Capacity Calculation...")
    divisions = [
        DivisionModel(id=1, name="IT Div A", academicYearId=1, academicLevelId=2, enrollment=60),
        DivisionModel(id=2, name="Chemical Div A", academicYearId=1, academicLevelId=2, enrollment=40),
        DivisionModel(id=3, name="Mech Div A", academicYearId=1, academicLevelId=2, enrollment=50),
    ]

    combined_class = CombinedClassModel(
        id=5,
        name="ILOC Cloud Computing",
        code="ILOC-CC",
        subjectId=301,
        divisionIds=[1, 2, 3],
        totalEnrollment=150,  # 60 + 40 + 50 = 150
    )

    session = SchedulableSession(
        sessionId="s_combined_1",
        requirementId=106,
        subjectId=301,
        sessionIndex=1,
        combinedClassId=5,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
    )

    req_capacity = calculate_session_required_capacity(
        session=session,
        divisions=divisions,
        combined_classes=[combined_class],
    )
    assert req_capacity == 150

    auditorium_small = Classroom(id=1, name="Hall 101", capacity=100, type="CLASSROOM", isActive=True)
    auditorium_large = Classroom(id=2, name="Grand Auditorium", capacity=200, type="CLASSROOM", isActive=True)

    valid_rooms, _ = filter_valid_classrooms_for_session(session, [auditorium_small, auditorium_large], req_capacity)
    valid_ids = [r.id for r in valid_rooms]

    assert 1 not in valid_ids  # 100 < 150 -> rejected
    assert 2 in valid_ids      # 200 >= 150 -> accepted
    print("[PASS] Combined class calculated aggregate capacity (150) and selected suitable auditorium.")


def test_preferred_capability_does_not_reject_room():
    print("\nTesting Preferred Capability Soft Metadata (Does NOT Reject Room)...")
    session = SchedulableSession(
        sessionId="s_test_7",
        requirementId=107,
        subjectId=207,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        resourceRequirements=[
            ResourceRequirementModel(
                resourceType="CLASSROOM",
                requiredCapabilities=["Projector"],
                preferredCapabilities=["Smart Board", "Air Conditioning"],  # Preferred!
            )
        ],
    )

    room_without_smartboard = Classroom(
        id=1,
        name="Standard Classroom",
        capacity=60,
        type="CLASSROOM",
        capabilities=["Projector"],  # Has required, lacks preferred
        isActive=True,
    )
    room_with_smartboard = Classroom(
        id=2,
        name="Smart Classroom",
        capacity=60,
        type="CLASSROOM",
        capabilities=["Projector", "Smart Board", "Air Conditioning"],
        isActive=True,
    )

    valid_rooms, pref_matches = filter_valid_classrooms_for_session(
        session,
        [room_without_smartboard, room_with_smartboard],
        required_capacity=50,
    )
    valid_ids = [r.id for r in valid_rooms]

    # BOTH rooms must be accepted!
    assert 1 in valid_ids
    assert 2 in valid_ids

    # Metadata check
    assert pref_matches[1] == []
    assert "smart board" in [p.lower() for p in pref_matches[2]]
    print("[PASS] Missing preferred capabilities did not reject room; matched preferences preserved in metadata.")


def test_two_sessions_room_non_overlap_in_solver():
    print("\nTesting Room Non-Overlap Constraint in Solver...")
    # Time grid: Period 1 (09:00-10:00), Period 2 (10:00-11:00)
    slots = [
        TimeSlot(id=1, day="Monday", startTime="09:00", endTime="10:00", periodId=1),
        TimeSlot(id=2, day="Monday", startTime="10:00", endTime="11:00", periodId=2),
    ]

    # Only ONE single room available
    single_room = Classroom(id=101, name="Solo Room", capacity=60, type="CLASSROOM", isActive=True)

    block_period_1 = ContiguousBlock(
        id="blk_p1",
        day="Monday",
        startTime="09:00",
        endTime="10:00",
        durationPeriods=1,
        durationMinutes=60,
        timeSlotIds=[1],
    )
    block_period_2 = ContiguousBlock(
        id="blk_p2",
        day="Monday",
        startTime="10:00",
        endTime="11:00",
        durationPeriods=1,
        durationMinutes=60,
        timeSlotIds=[2],
    )
    block_2_period = ContiguousBlock(
        id="blk_2p",
        day="Monday",
        startTime="09:00",
        endTime="11:00",
        durationPeriods=2,
        durationMinutes=120,
        timeSlotIds=[1, 2],
    )

    # Scenario A: Session 1 (2 periods: slots 1 & 2) and Session 2 (1 period: candidate at slot 1 or 2)
    # Both need Solo Room. Since Session 1 occupies BOTH slot 1 and slot 2, Session 2 cannot fit!
    session_1 = SchedulableSession(
        sessionId="sess_1_2period",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=2,
        durationMinutes=120,
        durationPeriods=2,
        candidateBlocks=[block_2_period],
        candidateClassrooms=[single_room],
    )
    session_2 = SchedulableSession(
        sessionId="sess_2_1period",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=2,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        candidateBlocks=[block_period_1, block_period_2],
        candidateClassrooms=[single_room],
    )

    status_overlap, _, reason = solve_sessions(
        sessions=[session_1, session_2],
        time_slots=slots,
        classrooms=[single_room],
    )

    assert status_overlap == "infeasible"
    print("[PASS] Conflicting sessions competing for single room during overlapping slots rejected by solver.")

    # Scenario B: Session A (slot 1) and Session B (slot 2) in Solo Room -> FEASIBLE!
    session_a = SchedulableSession(
        sessionId="sess_a",
        requirementId=1,
        subjectId=10,
        sessionIndex=1,
        divisionId=1,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        candidateBlocks=[block_period_1],
        candidateClassrooms=[single_room],
    )
    session_b = SchedulableSession(
        sessionId="sess_b",
        requirementId=2,
        subjectId=20,
        sessionIndex=1,
        divisionId=2,
        sessionTypeId=1,
        durationMinutes=60,
        durationPeriods=1,
        candidateBlocks=[block_period_2],
        candidateClassrooms=[single_room],
    )

    status_ok, entries, _ = solve_sessions(
        sessions=[session_a, session_b],
        time_slots=slots,
        classrooms=[single_room],
    )

    assert status_ok == "success"
    assert len(entries) == 2
    # Verify both share room 101 at different non-overlapping slots
    assert {e.timeSlotId for e in entries} == {1, 2}
    print("[PASS] Non-overlapping sessions in same room successfully scheduled.")


if __name__ == "__main__":
    test_insufficient_capacity_rejection()
    test_missing_required_capability_rejection()
    test_wrong_resource_type_rejection()
    test_inactive_room_rejection()
    test_valid_lab_accepted()
    test_combined_class_capacity_calculation()
    test_preferred_capability_does_not_reject_room()
    test_two_sessions_room_non_overlap_in_solver()
    print("\n=======================================================")
    print("ALL PHASE 7B-3 RESOURCE CONSTRAINT TESTS PASSED!")
    print("=======================================================")
