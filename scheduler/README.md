# Timetable Scheduler Microservice

FastAPI + OR-Tools CP-SAT solver. Called by the Node.js backend via HTTP.

## Setup

```bash
cd scheduler
python -m venv venv

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

## Running

```bash
uvicorn main:app --reload --port 8000
```

Server will be available at `http://localhost:8000`.

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness check |
| POST | `/schedule` | Run the timetable solver |
| GET | `/docs` | Swagger UI (auto-generated) |

### POST `/schedule` — Request body

```json
{
  "assignments": [
    { "id": 1, "teacherId": 1, "subjectId": 1, "semesterId": 1, "periodsPerWeek": 3 }
  ],
  "timeSlots": [
    { "id": 1, "day": "Monday", "startTime": "09:00", "endTime": "10:00" }
  ],
  "classrooms": [
    { "id": 1, "name": "Room 101", "building": "A", "capacity": 60 }
  ],
  "constraints": {}
}
```

### Response (success)

```json
{
  "status": "success",
  "entries": [
    { "teacherId": 1, "subjectId": 1, "semesterId": 1, "classroomId": 1, "timeSlotId": 4 }
  ]
}
```

### Hard Constraints Enforced

1. Each teaching-assignment task is assigned exactly one (slot, room) pair.
2. A teacher can teach at most once per time slot.
3. A semester can have at most one class per time slot.
4. A classroom can host at most one class per time slot.

## Architecture

```
Node.js (Express)
    │ POST /api/generate
    │
    ▼
Python (FastAPI)   ← this service
    │ POST /schedule
    │
    ▼
OR-Tools CP-SAT solver
    │
    ▼
JSON solution → Node.js saves entries via Prisma → Postgres
```
