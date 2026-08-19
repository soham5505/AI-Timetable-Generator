"""
Phase 7B-6 Integration Test Suite: Modern Scheduler Pipeline & Teaching Assignment.

Verifies:
  Test A: Modern dispatch routes through expand_teaching_requirements and solve_sessions.
  Test B: Teacher persistence — teacherId on TeachingRequirement is preserved in TimetableEntry.
  Test C: Faculty collision — two requirements with the same teacher cannot overlap.
  Test D: Faculty availability — hard blackout slots prevent scheduling for assigned teacher.
  Test E: Room constraint — LAB requirement cannot be scheduled in CLASSROOM.
  Test F: Student collision — same division/batch cannot receive overlapping sessions.
  Test G: Multi-period session — 2-period practical occupies both consecutive slots.
  Test H: Combined class — occupies all participating divisions simultaneously.
"""

import sys
from models import (
    ScheduleRequest,
    ScheduleResponse,
    TeachingRequirementModel,
    ResourceRequirementModel,
    SessionTypeModel,
    DivisionModel,
    BatchModel,
    CombinedClassModel,
    ScheduleProfileModel,
    SchedulePeriodModel,
    ScheduleBreakModel,
    TimeSlot,
    Classroom,
    FacultyAvailabilityModel,
    TeacherModel,
)
from main import schedule


def create_base_environment():
    """Builds a standard test schedule environment with profile, periods, and slots."""
    profile = ScheduleProfileModel(
        id=1,
        name="Standard College Profile",
        workingDays=["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        startTime="09:00",
        endTime="17:00",
        isActive=True,
    )

    periods = [
        SchedulePeriodModel(id=1, profileId=1, name="Period 1", periodNumber=1, startTime="09:00", endTime="10:00", orderIndex=1, isActive=True),
        SchedulePeriodModel(id=2, profileId=1, name="Period 2", periodNumber=2, startTime="10:00", endTime="11:00", orderIndex=2, isActive=True),
        SchedulePeriodModel(id=3, profileId=1, name="Period 3", periodNumber=3, startTime="11:00", endTime="12:00", orderIndex=3, isActive=True),
        SchedulePeriodModel(id=4, profileId=1, name="Period 4", periodNumber=4, startTime="13:00", endTime="14:00", orderIndex=4, isActive=True),
        SchedulePeriodModel(id=5, profileId=1, name="Period 5", periodNumber=5, startTime="14:00", endTime="15:00", orderIndex=5, isActive=True),
    ]

    breaks = [
        ScheduleBreakModel(id=1, profileId=1, name="Lunch Break", type="LUNCH", startTime="12:00", endTime="13:00", orderIndex=3),
    ]

    # Monday slots (IDs 101-105), Tuesday slots (IDs 201-205)
    time_slots = [
        TimeSlot(id=101, day="Monday", startTime="09:00", endTime="10:00", periodId=1),
        TimeSlot(id=102, day="Monday", startTime="10:00", endTime="11:00", periodId=2),
        TimeSlot(id=103, day="Monday", startTime="11:00", endTime="12:00", periodId=3),
        TimeSlot(id=104, day="Monday", startTime="13:00", endTime="14:00", periodId=4),
        TimeSlot(id=105, day="Monday", startTime="14:00", endTime="15:00", periodId=5),
        TimeSlot(id=201, day="Tuesday", startTime="09:00", endTime="10:00", periodId=1),
        TimeSlot(id=202, day="Tuesday", startTime="10:00", endTime="11:00", periodId=2),
        TimeSlot(id=203, day="Tuesday", startTime="11:00", endTime="12:00", periodId=3),
        TimeSlot(id=204, day="Tuesday", startTime="13:00", endTime="14:00", periodId=4),
        TimeSlot(id=205, day="Tuesday", startTime="14:00", endTime="15:00", periodId=5),
    ]

    session_types = [
        SessionTypeModel(id=1, name="Lecture", code="LEC", durationMinutes=60),
        SessionTypeModel(id=2, name="Practical", code="PRAC", durationMinutes=120),
    ]

    return profile, periods, breaks, time_slots, session_types


def test_a_modern_dispatch():
    """Test A: Modern TeachingRequirement triggers modern engine and returns diagnostic mode 'modern'."""
    print("Test A: Modern dispatch verification...")
    profile, periods, breaks, time_slots, session_types = create_base_environment()

    divisions = [DivisionModel(id=1, name="Division A", academicYearId=1, academicLevelId=1, enrollment=60)]
    classrooms = [Classroom(id=1, name="Room 101", capacity=70, type="CLASSROOM")]
    requirements = [
        TeachingRequirementModel(
            id=1,
            subjectId=10,
            divisionId=1,
            sessionTypeId=1,
            sessionTypeCode="LEC",
            sessionsPerWeek=1,
            durationMinutes=60,
            teacherId=5,
            resourceRequirements=[ResourceRequirementModel(resourceType="CLASSROOM", minimumCapacity=50)],
        )
    ]

    req = ScheduleRequest(
        mode="auto",
        requirements=requirements,
        divisions=divisions,
        classrooms=classrooms,
        timeSlots=time_slots,
        sessionTypes=session_types,
        scheduleProfiles=[profile],
        periods=periods,
        breaks=breaks,
    )

    response = schedule(req)
    assert response.status == "success", f"Expected success, got {response.status}: {response.reason}"
    assert response.diagnostics is not None
    assert response.diagnostics.mode == "modern", f"Expected mode 'modern', got {response.diagnostics.mode}"
    assert len(response.entries) == 1
    assert response.entries[0].divisionId == 1
    assert response.entries[0].subjectId == 10
    print("[PASS] Test A: Modern dispatch successfully verified.")


def test_b_teacher_persistence():
    """Test B: A TeachingRequirement with teacherId = 10 produces TimetableEntry with teacherId = 10."""
    print("Test B: Teacher persistence verification...")
    profile, periods, breaks, time_slots, session_types = create_base_environment()

    divisions = [DivisionModel(id=1, name="Division A", academicYearId=1, academicLevelId=1, enrollment=60)]
    classrooms = [Classroom(id=1, name="Room 101", capacity=70, type="CLASSROOM")]
    teachers = [TeacherModel(id=10, name="Dr. Alice Smith", email="alice@college.edu", departmentId=1)]
    requirements = [
        TeachingRequirementModel(
            id=1,
            subjectId=20,
            divisionId=1,
            sessionTypeId=1,
            sessionsPerWeek=1,
            durationMinutes=60,
            teacherId=10,
            resourceRequirements=[ResourceRequirementModel(resourceType="CLASSROOM", minimumCapacity=50)],
        )
    ]

    req = ScheduleRequest(
        mode="modern",
        requirements=requirements,
        divisions=divisions,
        teachers=teachers,
        classrooms=classrooms,
        timeSlots=time_slots,
        sessionTypes=session_types,
        scheduleProfiles=[profile],
        periods=periods,
        breaks=breaks,
    )

    response = schedule(req)
    assert response.status == "success", f"Expected success, got {response.status}: {response.reason}"
    assert len(response.entries) == 1
    assert response.entries[0].teacherId == 10, f"Expected teacherId 10, got {response.entries[0].teacherId}"
    print("[PASS] Test B: Teacher persistence (teacherId=10) verified.")


def test_c_faculty_collision():
    """Test C: Two requirements assigned to the same teacher cannot occupy overlapping slots."""
    print("Test C: Faculty collision via modern pipeline...")
    profile, periods, breaks, _, session_types = create_base_environment()

    # Only 1 single time slot exists
    single_slot = [TimeSlot(id=101, day="Monday", startTime="09:00", endTime="10:00", periodId=1)]
    # Two distinct rooms
    classrooms = [
        Classroom(id=1, name="Room 101", capacity=70, type="CLASSROOM"),
        Classroom(id=2, name="Room 102", capacity=70, type="CLASSROOM"),
    ]
    # Two different divisions
    divisions = [
        DivisionModel(id=1, name="Division A", academicYearId=1, academicLevelId=1, enrollment=60),
        DivisionModel(id=2, name="Division B", academicYearId=1, academicLevelId=1, enrollment=60),
    ]
    # Both requirements assigned to SAME teacher (teacherId=7)
    requirements = [
        TeachingRequirementModel(
            id=1,
            subjectId=10,
            divisionId=1,
            sessionTypeId=1,
            sessionsPerWeek=1,
            teacherId=7,
            resourceRequirements=[ResourceRequirementModel(resourceType="CLASSROOM", minimumCapacity=50)],
        ),
        TeachingRequirementModel(
            id=2,
            subjectId=20,
            divisionId=2,
            sessionTypeId=1,
            sessionsPerWeek=1,
            teacherId=7,
            resourceRequirements=[ResourceRequirementModel(resourceType="CLASSROOM", minimumCapacity=50)],
        ),
    ]

    req = ScheduleRequest(
        mode="modern",
        requirements=requirements,
        divisions=divisions,
        classrooms=classrooms,
        timeSlots=single_slot,
        sessionTypes=session_types,
        scheduleProfiles=[profile],
        periods=periods,
        breaks=breaks,
    )

    response = schedule(req)
    assert response.status == "infeasible", f"Expected infeasible due to faculty double-booking, got {response.status}"
    print("[PASS] Test C: Faculty collision constraint verified.")


def test_d_faculty_availability():
    """Test D: Hard faculty blackout prevents scheduling for assigned teacher."""
    print("Test D: Faculty availability via modern pipeline...")
    profile, periods, breaks, _, session_types = create_base_environment()

    # Two slots available
    two_slots = [
        TimeSlot(id=101, day="Monday", startTime="09:00", endTime="10:00", periodId=1),
        TimeSlot(id=102, day="Monday", startTime="10:00", endTime="11:00", periodId=2),
    ]
    classrooms = [Classroom(id=1, name="Room 101", capacity=70, type="CLASSROOM")]
    divisions = [DivisionModel(id=1, name="Division A", academicYearId=1, academicLevelId=1, enrollment=60)]

    # Teacher 8 has a hard blackout on slot 101
    availabilities = [
        FacultyAvailabilityModel(id=1, teacherId=8, day="Monday", timeSlotId=101, isAvailable=False, isSoft=False)
    ]

    requirements = [
        TeachingRequirementModel(
            id=1,
            subjectId=10,
            divisionId=1,
            sessionTypeId=1,
            sessionsPerWeek=1,
            teacherId=8,
            resourceRequirements=[ResourceRequirementModel(resourceType="CLASSROOM", minimumCapacity=50)],
        )
    ]

    req = ScheduleRequest(
        mode="modern",
        requirements=requirements,
        divisions=divisions,
        classrooms=classrooms,
        timeSlots=two_slots,
        facultyAvailabilities=availabilities,
        sessionTypes=session_types,
        scheduleProfiles=[profile],
        periods=periods,
        breaks=breaks,
    )

    response = schedule(req)
    assert response.status == "success", f"Expected success, got {response.status}: {response.reason}"
    assert len(response.entries) == 1
    # Must be scheduled in slot 102, NOT 101
    assert response.entries[0].timeSlotId == 102, f"Expected slot 102 (available), got {response.entries[0].timeSlotId}"
    print("[PASS] Test D: Faculty availability blackout avoided slot 101 and placed in slot 102.")


def test_e_room_constraint():
    """Test E: A requirement requiring LAB must not receive a CLASSROOM."""
    print("Test E: Resource type constraint via modern pipeline...")
    profile, periods, breaks, time_slots, session_types = create_base_environment()

    divisions = [DivisionModel(id=1, name="Division A", academicYearId=1, academicLevelId=1, enrollment=60)]
    # Only a CLASSROOM exists
    classrooms = [Classroom(id=1, name="Lecture Hall 101", capacity=70, type="CLASSROOM")]

    # Requirement strictly needs a LAB
    requirements = [
        TeachingRequirementModel(
            id=1,
            subjectId=30,
            divisionId=1,
            sessionTypeId=1,
            sessionsPerWeek=1,
            teacherId=1,
            resourceRequirements=[ResourceRequirementModel(resourceType="LAB", minimumCapacity=50)],
        )
    ]

    req = ScheduleRequest(
        mode="modern",
        requirements=requirements,
        divisions=divisions,
        classrooms=classrooms,
        timeSlots=time_slots,
        sessionTypes=session_types,
        scheduleProfiles=[profile],
        periods=periods,
        breaks=breaks,
    )

    response = schedule(req)
    assert response.status == "infeasible", f"Expected infeasible due to no matching LAB, got {response.status}"
    print("[PASS] Test E: Resource type requirement strictly enforced.")


def test_f_student_collision():
    """Test F: Same division cannot receive overlapping sessions."""
    print("Test F: Student division collision via modern pipeline...")
    profile, periods, breaks, _, session_types = create_base_environment()

    # Only 1 single time slot exists
    single_slot = [TimeSlot(id=101, day="Monday", startTime="09:00", endTime="10:00", periodId=1)]
    # Two distinct rooms and two distinct teachers
    classrooms = [
        Classroom(id=1, name="Room 101", capacity=70, type="CLASSROOM"),
        Classroom(id=2, name="Room 102", capacity=70, type="CLASSROOM"),
    ]
    divisions = [DivisionModel(id=1, name="Division A", academicYearId=1, academicLevelId=1, enrollment=60)]

    # Two different subjects, two different teachers, but SAME division
    requirements = [
        TeachingRequirementModel(
            id=1,
            subjectId=10,
            divisionId=1,
            sessionTypeId=1,
            sessionsPerWeek=1,
            teacherId=1,
            resourceRequirements=[ResourceRequirementModel(resourceType="CLASSROOM", minimumCapacity=50)],
        ),
        TeachingRequirementModel(
            id=2,
            subjectId=20,
            divisionId=1,
            sessionTypeId=1,
            sessionsPerWeek=1,
            teacherId=2,
            resourceRequirements=[ResourceRequirementModel(resourceType="CLASSROOM", minimumCapacity=50)],
        ),
    ]

    req = ScheduleRequest(
        mode="modern",
        requirements=requirements,
        divisions=divisions,
        classrooms=classrooms,
        timeSlots=single_slot,
        sessionTypes=session_types,
        scheduleProfiles=[profile],
        periods=periods,
        breaks=breaks,
    )

    response = schedule(req)
    assert response.status == "infeasible", f"Expected infeasible due to student division clash, got {response.status}"
    print("[PASS] Test F: Student cohort collision strictly rejected.")


def test_g_multi_period_session():
    """Test G: A 2-period practical occupies both required atomic time slots."""
    print("Test G: Multi-period practical session verification...")
    profile, periods, breaks, time_slots, session_types = create_base_environment()

    divisions = [DivisionModel(id=1, name="Division A", academicYearId=1, academicLevelId=1, enrollment=60)]
    classrooms = [Classroom(id=1, name="Computer Lab 1", capacity=70, type="LAB")]

    # Practical requiring 120 minutes (2 periods)
    requirements = [
        TeachingRequirementModel(
            id=1,
            subjectId=50,
            divisionId=1,
            sessionTypeId=2,
            sessionTypeCode="PRAC",
            sessionsPerWeek=1,
            durationMinutes=120,
            teacherId=3,
            resourceRequirements=[ResourceRequirementModel(resourceType="LAB", minimumCapacity=50)],
        )
    ]

    req = ScheduleRequest(
        mode="modern",
        requirements=requirements,
        divisions=divisions,
        classrooms=classrooms,
        timeSlots=time_slots,
        sessionTypes=session_types,
        scheduleProfiles=[profile],
        periods=periods,
        breaks=breaks,
    )

    response = schedule(req)
    assert response.status == "success", f"Expected success, got {response.status}: {response.reason}"
    # Exactly 2 entries representing the 2 consecutive slots
    assert len(response.entries) == 2, f"Expected 2 slot entries for 2-period practical, got {len(response.entries)}"
    
    slot_ids = {e.timeSlotId for e in response.entries}
    # Check valid contiguous pair: (101, 102), (102, 103), (104, 105), etc.
    valid_pairs = [{101, 102}, {102, 103}, {104, 105}, {201, 202}, {202, 203}, {204, 205}]
    assert slot_ids in valid_pairs, f"Slots {slot_ids} not a valid continuous 2-period pair!"
    assert all(e.teacherId == 3 for e in response.entries)
    assert all(e.classroomId == 1 for e in response.entries)
    print(f"[PASS] Test G: 2-period practical successfully scheduled across slots {slot_ids}.")


def test_h_combined_class():
    """Test H: Combined class occupies all participating divisions."""
    print("Test H: Combined class verification...")
    profile, periods, breaks, _, session_types = create_base_environment()

    # Single slot available
    single_slot = [TimeSlot(id=101, day="Monday", startTime="09:00", endTime="10:00", periodId=1)]
    classrooms = [
        Classroom(id=1, name="Auditorium", capacity=150, type="CLASSROOM"),
        Classroom(id=2, name="Room 102", capacity=70, type="CLASSROOM"),
    ]

    divisions = [
        DivisionModel(id=1, name="Division A", academicYearId=1, academicLevelId=1, enrollment=60),
        DivisionModel(id=2, name="Division B", academicYearId=1, academicLevelId=1, enrollment=60),
    ]

    combined_classes = [
        CombinedClassModel(id=1, name="Joint Lecture", code="JL-1", subjectId=100, divisionIds=[1, 2], totalEnrollment=120)
    ]

    # Combined class with participating divisions [1, 2] AND a single lecture for Division 1 in the same slot
    requirements = [
        TeachingRequirementModel(
            id=1,
            subjectId=100,
            combinedClassId=1,
            sessionTypeId=1,
            sessionsPerWeek=1,
            teacherId=1,
            resourceRequirements=[ResourceRequirementModel(resourceType="CLASSROOM", minimumCapacity=100)],
        ),
        TeachingRequirementModel(
            id=2,
            subjectId=200,
            divisionId=1,
            sessionTypeId=1,
            sessionsPerWeek=1,
            teacherId=2,
            resourceRequirements=[ResourceRequirementModel(resourceType="CLASSROOM", minimumCapacity=50)],
        ),
    ]

    req = ScheduleRequest(
        mode="modern",
        requirements=requirements,
        divisions=divisions,
        combinedClasses=combined_classes,
        classrooms=classrooms,
        timeSlots=single_slot,
        sessionTypes=session_types,
        scheduleProfiles=[profile],
        periods=periods,
        breaks=breaks,
    )

    response = schedule(req)
    assert response.status == "infeasible", f"Expected infeasible due to combined class clash with Division 1, got {response.status}"
    print("[PASS] Test H: Combined class cohort occupancy verified.")


if __name__ == "__main__":
    print("=======================================================")
    print("RUNNING PHASE 7B-6 MODERN INTEGRATION TEST SUITE")
    print("=======================================================")
    test_a_modern_dispatch()
    test_b_teacher_persistence()
    test_c_faculty_collision()
    test_d_faculty_availability()
    test_e_room_constraint()
    test_f_student_collision()
    test_g_multi_period_session()
    test_h_combined_class()
    print("=======================================================")
    print("ALL PHASE 7B-6 INTEGRATION TESTS PASSED (8/8)!")
    print("=======================================================")
