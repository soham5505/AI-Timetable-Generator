"""
Phase 7B-1 & 7B-2 Unit Tests:
  - 1-period lecture candidate blocks
  - 2-period practical candidate blocks
  - Practical crossing lunch break rejected
  - Practical at end of day without enough periods rejected
  - Batch requirement expanding into all active batches
  - sessionsPerWeek = N expansion
  - TeachingRequirement duration override
"""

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
    ResourceRequirementModel,
)
from session_builder import (
    expand_teaching_requirements,
    get_all_candidate_blocks,
    compute_contiguous_blocks_for_day,
)


def create_sample_time_grid():
    """
    Creates a standard single-day grid:
      Period 1: 09:00 - 10:00
      Period 2: 10:00 - 11:00
      Period 3: 11:00 - 12:00
      LUNCH:    12:00 - 13:00  (Break)
      Period 4: 13:00 - 14:00
      Period 5: 14:00 - 15:00
    """
    slots = [
        TimeSlot(id=1, day="Monday", startTime="09:00", endTime="10:00", periodId=1),
        TimeSlot(id=2, day="Monday", startTime="10:00", endTime="11:00", periodId=2),
        TimeSlot(id=3, day="Monday", startTime="11:00", endTime="12:00", periodId=3),
        TimeSlot(id=4, day="Monday", startTime="13:00", endTime="14:00", periodId=4),
        TimeSlot(id=5, day="Monday", startTime="14:00", endTime="15:00", periodId=5),
    ]

    breaks = [
        ScheduleBreakModel(
            id=1,
            profileId=1,
            name="Lunch Break",
            type="LUNCH",
            startTime="12:00",
            endTime="13:00",
            orderIndex=4,
        )
    ]

    return slots, breaks


def test_1_period_lecture():
    print("Testing 1-Period Lecture Candidate Blocks...")
    slots, breaks = create_sample_time_grid()
    blocks = compute_contiguous_blocks_for_day(
        day="Monday",
        slots=slots,
        breaks=breaks,
        required_periods=1,
    )

    # 5 individual periods available
    assert len(blocks) == 5
    assert blocks[0].startTime == "09:00" and blocks[0].endTime == "10:00"
    assert blocks[4].startTime == "14:00" and blocks[4].endTime == "15:00"
    for b in blocks:
        assert b.durationPeriods == 1
        assert len(b.timeSlotIds) == 1
    print("[PASS] 1-Period lecture blocks correctly generated (5 slots).")


def test_2_period_practical_and_lunch_rejection():
    print("\nTesting 2-Period Practical & Lunch Crossing Rejection...")
    slots, breaks = create_sample_time_grid()
    blocks = compute_contiguous_blocks_for_day(
        day="Monday",
        slots=slots,
        breaks=breaks,
        required_periods=2,
    )

    # Valid 2-period pairs:
    # (P1, P2): 09:00 - 11:00 -> VALID
    # (P2, P3): 10:00 - 12:00 -> VALID
    # (P3, P4): 11:00 - 14:00 -> INVALID (Period 3 ends 12:00, Period 4 starts 13:00, crosses Lunch)
    # (P4, P5): 13:00 - 15:00 -> VALID
    assert len(blocks) == 3

    block_times = [(b.startTime, b.endTime) for b in blocks]
    assert ("09:00", "11:00") in block_times
    assert ("10:00", "12:00") in block_times
    assert ("13:00", "15:00") in block_times

    # Verify that Period 3 to Period 4 is strictly excluded
    assert ("11:00", "14:00") not in block_times
    assert ("11:00", "13:00") not in block_times
    print("[PASS] 2-Period practical generated exactly 3 valid blocks; lunch bridge was strictly rejected.")


def test_end_of_day_overflow_rejection():
    print("\nTesting End-of-Day Boundary Overflow Rejection...")
    slots, breaks = create_sample_time_grid()
    blocks = compute_contiguous_blocks_for_day(
        day="Monday",
        slots=slots,
        breaks=breaks,
        required_periods=2,
    )

    # Period 5 (14:00 - 15:00) is the last period. A 2-period block CANNOT start at 14:00
    start_times = [b.startTime for b in blocks]
    assert "14:00" not in start_times
    print("[PASS] End-of-day period 5 cannot start a 2-period practical (rejected).")


def test_batch_requirement_expansion():
    print("\nTesting Batch Requirement Expansion (batchRequired = True)...")
    slots, breaks = create_sample_time_grid()

    session_types = [
        SessionTypeModel(id=1, name="Lecture", code="LEC", durationMinutes=60),
        SessionTypeModel(id=2, name="Practical", code="PRAC", durationMinutes=120),
    ]

    divisions = [
        DivisionModel(
            id=10,
            name="Division 3A",
            academicYearId=1,
            academicLevelId=3,
            enrollment=60,
            batches=[
                BatchModel(id=101, name="Batch A1", divisionId=10, enrollment=20, isActive=True),
                BatchModel(id=102, name="Batch A2", divisionId=10, enrollment=20, isActive=True),
                BatchModel(id=103, name="Batch A3", divisionId=10, enrollment=20, isActive=True),
            ],
        )
    ]

    req = TeachingRequirementModel(
        id=501,
        subjectId=201,
        divisionId=10,
        combinedClassId=None,
        sessionTypeId=2,  # Practical (120m)
        sessionsPerWeek=1,
        batchRequired=True,
        isActive=True,
    )

    sessions = expand_teaching_requirements(
        requirements=[req],
        session_types=session_types,
        divisions=divisions,
        batches=[],
        combined_classes=[],
        schedule_profiles=[],
        time_slots=slots,
        breaks=breaks,
    )

    # 1 requirement * 3 batches * 1 session/week = 3 discrete sessions
    assert len(sessions) == 3
    batch_ids = {s.batchId for s in sessions}
    assert batch_ids == {101, 102, 103}
    for s in sessions:
        assert s.divisionId == 10
        assert s.durationMinutes == 120
        assert s.durationPeriods == 2
        assert len(s.candidateBlocks) == 3
    print("[PASS] Batch practical expanded into 3 distinct batch sessions with respective batchIds.")


def test_sessions_per_week_expansion():
    print("\nTesting sessionsPerWeek = N Expansion...")
    slots, breaks = create_sample_time_grid()

    session_types = [
        SessionTypeModel(id=1, name="Lecture", code="LEC", durationMinutes=60),
    ]

    divisions = [
        DivisionModel(
            id=10,
            name="Division 3A",
            academicYearId=1,
            academicLevelId=3,
            enrollment=60,
        )
    ]

    req = TeachingRequirementModel(
        id=502,
        subjectId=202,
        divisionId=10,
        combinedClassId=None,
        sessionTypeId=1,
        sessionsPerWeek=4,
        batchRequired=False,
        isActive=True,
    )

    sessions = expand_teaching_requirements(
        requirements=[req],
        session_types=session_types,
        divisions=divisions,
        batches=[],
        combined_classes=[],
        schedule_profiles=[],
        time_slots=slots,
        breaks=breaks,
    )

    # sessionsPerWeek = 4 -> 4 distinct sessions
    assert len(sessions) == 4
    session_indices = [s.sessionIndex for s in sessions]
    assert session_indices == [1, 2, 3, 4]
    for s in sessions:
        assert s.divisionId == 10
        assert s.batchId is None
        assert s.durationPeriods == 1
    print("[PASS] sessionsPerWeek = 4 expanded into 4 distinct weekly sessions (indices 1..4).")


def test_duration_override():
    print("\nTesting Duration Override (TeachingRequirement.durationMinutes)...")
    slots, breaks = create_sample_time_grid()

    # SessionType default is 60m
    session_types = [
        SessionTypeModel(id=1, name="Lecture", code="LEC", durationMinutes=60),
    ]

    divisions = [
        DivisionModel(id=10, name="Division 3A", academicYearId=1, academicLevelId=3, enrollment=60)
    ]

    # Requirement overrides duration to 120m
    req = TeachingRequirementModel(
        id=503,
        subjectId=203,
        divisionId=10,
        sessionTypeId=1,
        sessionsPerWeek=1,
        durationMinutes=120,  # Override!
        batchRequired=False,
        isActive=True,
    )

    sessions = expand_teaching_requirements(
        requirements=[req],
        session_types=session_types,
        divisions=divisions,
        batches=[],
        combined_classes=[],
        schedule_profiles=[],
        time_slots=slots,
        breaks=breaks,
        base_period_duration=60,
    )

    assert len(sessions) == 1
    assert sessions[0].durationMinutes == 120
    assert sessions[0].durationPeriods == 2
    assert len(sessions[0].candidateBlocks) == 3
    print("[PASS] Duration override resolved to 120 minutes (2 periods).")


if __name__ == "__main__":
    test_1_period_lecture()
    test_2_period_practical_and_lunch_rejection()
    test_end_of_day_overflow_rejection()
    test_batch_requirement_expansion()
    test_sessions_per_week_expansion()
    test_duration_override()
    print("\n=======================================================")
    print("ALL PHASE 7B-1 & 7B-2 UNIT TESTS PASSED SUCCESSFULLY!")
    print("=======================================================")
