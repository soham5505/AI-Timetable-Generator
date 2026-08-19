"""
Phase 7A Microservice Contract & Model Validation Test Suite.

Tests:
  1. Legacy ScheduleRequest parsing and validation.
  2. Complete Modern ScheduleRequest parsing with all Phase 1-6 models:
     - Divisions & Batches
     - Programs
     - ScheduleProfiles with Periods & Breaks
     - SessionTypes (LEC, PRAC)
     - Faculty (Teachers, Eligibility, Availability, Workload)
     - Classrooms with Capabilities & Program Preferences
     - TeachingRequirements with ResourceRequirements
     - CombinedClasses
  3. Serialization and Deserialization of ScheduleResponse with TimetableEntry items and Diagnostics.
"""

import json
from models import (
    ScheduleRequest,
    ScheduleResponse,
    ScheduleDiagnostics,
    Assignment,
    TimeSlot,
    Classroom,
    BatchModel,
    DivisionModel,
    ProgramModel,
    SchedulePeriodModel,
    ScheduleBreakModel,
    ScheduleProfileModel,
    SessionTypeModel,
    TeacherModel,
    FacultyEligibilityModel,
    FacultyAvailabilityModel,
    FacultyWorkloadModel,
    ResourceRequirementModel,
    TeachingRequirementModel,
    CombinedClassModel,
    TimetableEntry,
)


def test_legacy_payload():
    print("Testing Legacy Payload Parsing...")
    raw_payload = {
        "mode": "legacy",
        "assignments": [
            {
                "id": 1,
                "teacherId": 101,
                "subjectId": 201,
                "semesterId": 1,
                "periodsPerWeek": 3,
                "isLab": False,
            }
        ],
        "timeSlots": [
            {
                "id": 1,
                "day": "Monday",
                "startTime": "09:00",
                "endTime": "10:00",
            }
        ],
        "classrooms": [
            {
                "id": 1,
                "name": "Room 101",
                "building": "Admin",
                "capacity": 60,
                "isLabRoom": False,
            }
        ],
        "constraints": {
            "avoidDays": ["Sunday"],
            "maxDailyPeriodsPerTeacher": 4,
        },
    }

    req = ScheduleRequest.model_validate(raw_payload)
    assert req.mode == "legacy"
    assert len(req.assignments) == 1
    assert req.assignments[0].periodsPerWeek == 3
    assert len(req.timeSlots) == 1
    assert len(req.classrooms) == 1
    assert req.constraints.maxDailyPeriodsPerTeacher == 4
    print("[PASS] Legacy payload validated successfully.")


def test_complete_modern_payload():
    print("\nTesting Complete Modern Phase 1-6 Payload Parsing...")
    raw_modern_payload = {
        "mode": "modern",
        "divisions": [
            {
                "id": 1,
                "name": "Division A",
                "academicYearId": 1,
                "academicLevelId": 2,
                "enrollment": 60,
                "programId": 10,
                "scheduleProfileId": 1,
                "isActive": True,
                "batches": [
                    {
                        "id": 101,
                        "name": "Batch A1",
                        "divisionId": 1,
                        "enrollment": 20,
                        "isActive": True,
                    },
                    {
                        "id": 102,
                        "name": "Batch A2",
                        "divisionId": 1,
                        "enrollment": 20,
                        "isActive": True,
                    },
                    {
                        "id": 103,
                        "name": "Batch A3",
                        "divisionId": 1,
                        "enrollment": 20,
                        "isActive": True,
                    },
                ],
            }
        ],
        "programs": [
            {
                "id": 10,
                "name": "Information Technology",
                "code": "IT",
                "departmentId": 1,
                "scheduleProfileId": 1,
            }
        ],
        "scheduleProfiles": [
            {
                "id": 1,
                "name": "Regular Engineering Schedule",
                "description": "Standard 8-period day with lunch break",
                "workingDays": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                "startTime": "09:15",
                "endTime": "16:15",
                "isActive": True,
                "periods": [
                    {
                        "id": 1,
                        "profileId": 1,
                        "name": "Period 1",
                        "periodNumber": 1,
                        "startTime": "09:15",
                        "endTime": "10:15",
                        "orderIndex": 1,
                        "isActive": True,
                    },
                    {
                        "id": 2,
                        "profileId": 1,
                        "name": "Period 2",
                        "periodNumber": 2,
                        "startTime": "10:15",
                        "endTime": "11:15",
                        "orderIndex": 2,
                        "isActive": True,
                    },
                ],
                "breaks": [
                    {
                        "id": 1,
                        "profileId": 1,
                        "name": "Lunch Break",
                        "type": "LUNCH",
                        "startTime": "12:15",
                        "endTime": "13:00",
                        "orderIndex": 4,
                    }
                ],
            }
        ],
        "sessionTypes": [
            {
                "id": 1,
                "name": "Lecture",
                "code": "LEC",
                "durationMinutes": 60,
                "isActive": True,
            },
            {
                "id": 2,
                "name": "Practical",
                "code": "PRAC",
                "durationMinutes": 120,
                "isActive": True,
            },
        ],
        "teachers": [
            {
                "id": 501,
                "name": "Dr. Sarah Jenkins",
                "email": "sarah.jenkins@college.edu",
                "departmentId": 1,
                "designation": "Associate Professor",
                "employeeId": "EMP-0501",
                "isActive": True,
            }
        ],
        "facultyEligibilities": [
            {
                "id": 1,
                "teacherId": 501,
                "subjectId": 301,
            }
        ],
        "facultyAvailabilities": [
            {
                "id": 1,
                "teacherId": 501,
                "day": "Wednesday",
                "timeSlotId": None,
                "isAvailable": False,
                "isSoft": False,
                "note": "Dean office hours",
            }
        ],
        "facultyWorkloads": [
            {
                "id": 1,
                "teacherId": 501,
                "maxPeriodsPerWeek": 16,
                "maxPeriodsPerDay": 4,
                "maxConsecutivePeriods": 2,
                "notes": "Senior faculty workload limit",
            }
        ],
        "classrooms": [
            {
                "id": 201,
                "name": "IT Lab 1",
                "building": "Mechanical Building",
                "buildingId": 3,
                "zoneId": 5,
                "capacity": 35,
                "isLabRoom": True,
                "type": "LAB",
                "capabilities": ["Computers", "Projector", "GPU Workstations"],
                "posX": 100,
                "posY": 200,
                "preferredProgramIds": [10],
                "allowedProgramIds": [10, 11],
                "restrictedProgramIds": [],
                "preferredDepartmentIds": [1],
                "allowedDepartmentIds": [1, 2],
            }
        ],
        "timeSlots": [
            {
                "id": 1,
                "day": "Monday",
                "startTime": "09:15",
                "endTime": "10:15",
                "profileId": 1,
                "periodId": 1,
            },
            {
                "id": 2,
                "day": "Monday",
                "startTime": "10:15",
                "endTime": "11:15",
                "profileId": 1,
                "periodId": 2,
            },
        ],
        "requirements": [
            {
                "id": 1001,
                "subjectId": 301,
                "divisionId": 1,
                "combinedClassId": None,
                "sessionTypeId": 2,
                "sessionTypeCode": "PRAC",
                "sessionsPerWeek": 1,
                "durationMinutes": 120,
                "batchRequired": True,
                "isActive": True,
                "teacherId": 501,
                "notes": "Weekly practical for all batches",
                "resourceRequirements": [
                    {
                        "id": 1,
                        "teachingRequirementId": 1001,
                        "resourceType": "LAB",
                        "minimumCapacity": 20,
                        "requiredCapabilities": ["Computers"],
                        "preferredCapabilities": ["GPU Workstations"],
                    }
                ],
            }
        ],
        "combinedClasses": [
            {
                "id": 1,
                "name": "ILOC Cloud Computing",
                "code": "ILOC-CC",
                "subjectId": 305,
                "divisionIds": [1, 2],
                "totalEnrollment": 110,
            }
        ],
    }

    req = ScheduleRequest.model_validate(raw_modern_payload)
    assert req.mode == "modern"
    assert len(req.divisions) == 1
    assert len(req.divisions[0].batches) == 3
    assert len(req.scheduleProfiles) == 1
    assert len(req.scheduleProfiles[0].periods) == 2
    assert len(req.scheduleProfiles[0].breaks) == 1
    assert len(req.sessionTypes) == 2
    assert len(req.teachers) == 1
    assert len(req.facultyEligibilities) == 1
    assert len(req.facultyAvailabilities) == 1
    assert req.facultyAvailabilities[0].isSoft is False
    assert len(req.facultyWorkloads) == 1
    assert req.facultyWorkloads[0].maxConsecutivePeriods == 2
    assert len(req.classrooms) == 1
    assert "GPU Workstations" in req.classrooms[0].capabilities
    assert len(req.requirements) == 1
    assert req.requirements[0].batchRequired is True
    assert req.requirements[0].durationMinutes == 120
    assert len(req.requirements[0].resourceRequirements) == 1
    assert len(req.combinedClasses) == 1
    assert req.combinedClasses[0].totalEnrollment == 110
    print("[PASS] Modern Phase 1-6 payload parsed and validated successfully.")


def test_response_and_diagnostics():
    print("\nTesting ScheduleResponse & Diagnostics Serialization...")
    diag = ScheduleDiagnostics(
        mode="modern",
        totalRequirements=5,
        totalSessionsRequested=12,
        totalClassrooms=8,
        totalTimeSlots=40,
        warnings=[],
    )

    entry = TimetableEntry(
        teacherId=501,
        subjectId=301,
        semesterId=None,
        divisionId=1,
        batchId=101,
        combinedClassId=None,
        classroomId=201,
        timeSlotId=1,
        periodId=1,
        isCombinedClass=False,
    )

    resp = ScheduleResponse(
        status="success",
        entries=[entry],
        diagnostics=diag,
    )

    json_str = resp.model_dump_json()
    parsed_json = json.loads(json_str)

    assert parsed_json["status"] == "success"
    assert parsed_json["entries"][0]["divisionId"] == 1
    assert parsed_json["entries"][0]["batchId"] == 101
    assert parsed_json["diagnostics"]["mode"] == "modern"
    assert parsed_json["diagnostics"]["totalRequirements"] == 5
    print("[PASS] ScheduleResponse & Diagnostics serialized/deserialized successfully.")


if __name__ == "__main__":
    test_legacy_payload()
    test_complete_modern_payload()
    test_response_and_diagnostics()
    print("\n=======================================================")
    print("ALL PHASE 7A CONTRACT & MODEL VALIDATION TESTS PASSED!")
    print("=======================================================")
