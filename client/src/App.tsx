import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
// Using placeholders for pages until they are built
import { Suspense, lazy } from 'react';
import { ProtectedRoute } from './auth/ProtectedRoute';

// Lazy loading pages
const Dashboard = lazy(() => import('./pages/Dashboard'));
const TimetableGrid = lazy(() => import('./pages/TimetableGrid'));
const Teachers = lazy(() => import('./pages/Teachers'));
const Subjects = lazy(() => import('./pages/Subjects'));
const Login = lazy(() => import('./pages/Login'));
const Departments = lazy(() => import('./pages/Departments'));
const Classrooms = lazy(() => import('./pages/Classrooms'));
const Semesters = lazy(() => import('./pages/Semesters'));
const TimeSlots = lazy(() => import('./pages/TimeSlots'));
const TeachingAssignments = lazy(() => import('./pages/TeachingAssignments'));
const AcademicYears = lazy(() => import('./pages/AcademicYears'));
const Programs = lazy(() => import('./pages/Programs'));
const AcademicLevels = lazy(() => import('./pages/AcademicLevels'));
const Divisions = lazy(() => import('./pages/Divisions'));
const Batches = lazy(() => import('./pages/Batches'));
const Buildings = lazy(() => import('./pages/Buildings'));
const Zones = lazy(() => import('./pages/Zones'));
const CampusMap = lazy(() => import('./pages/CampusMap'));
const ScheduleProfiles = lazy(() => import('./pages/ScheduleProfiles'));
const TimePeriods = lazy(() => import('./pages/TimePeriods'));
const Breaks = lazy(() => import('./pages/Breaks'));
const SessionTypes = lazy(() => import('./pages/SessionTypes'));
const TeachingRequirements = lazy(() => import('./pages/TeachingRequirements'));
const CombinedClasses = lazy(() => import('./pages/CombinedClasses'));

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Suspense fallback={<div /> }><Login /></Suspense>} />
      <Route element={<ProtectedRoute />}>
      <Route path="/" element={<Layout />}>
        <Route index element={
          <Suspense fallback={<div className="p-8">Loading dashboard...</div>}>
            <Dashboard />
          </Suspense>
        } />
        <Route path="timetable" element={
          <Suspense fallback={<div className="p-8">Loading timetable...</div>}>
            <TimetableGrid />
          </Suspense>
        } />
        <Route path="teachers" element={
          <Suspense fallback={<div className="p-8">Loading teachers...</div>}>
            <Teachers />
          </Suspense>
        } />
        <Route path="subjects" element={
          <Suspense fallback={<div className="p-8">Loading subjects...</div>}>
            <Subjects />
          </Suspense>
        } />
        <Route path="departments" element={<Suspense fallback={<div className="p-8">Loading departments...</div>}><Departments /></Suspense>} />
        <Route path="classrooms" element={<Suspense fallback={<div className="p-8">Loading classrooms...</div>}><Classrooms /></Suspense>} />
        <Route path="semesters" element={<Suspense fallback={<div className="p-8">Loading semesters...</div>}><Semesters /></Suspense>} />
        <Route path="time-slots" element={<Suspense fallback={<div className="p-8">Loading time slots...</div>}><TimeSlots /></Suspense>} />
        <Route path="teaching-assignments" element={<Suspense fallback={<div className="p-8">Loading teaching assignments...</div>}><TeachingAssignments /></Suspense>} />
        <Route path="academic-years" element={<Suspense fallback={<div className="p-8">Loading academic years...</div>}><AcademicYears /></Suspense>} />
        <Route path="programs" element={<Suspense fallback={<div className="p-8">Loading programs...</div>}><Programs /></Suspense>} />
        <Route path="academic-levels" element={<Suspense fallback={<div className="p-8">Loading academic levels...</div>}><AcademicLevels /></Suspense>} />
        <Route path="divisions" element={<Suspense fallback={<div className="p-8">Loading divisions...</div>}><Divisions /></Suspense>} />
        <Route path="batches" element={<Suspense fallback={<div className="p-8">Loading batches...</div>}><Batches /></Suspense>} />
        <Route path="buildings" element={<Suspense fallback={<div className="p-8">Loading buildings...</div>}><Buildings /></Suspense>} />
        <Route path="zones" element={<Suspense fallback={<div className="p-8">Loading zones...</div>}><Zones /></Suspense>} />
        <Route path="campus-map" element={<Suspense fallback={<div className="p-8">Loading campus map...</div>}><CampusMap /></Suspense>} />
        {/* Phase 4 — Schedule Setup */}
        <Route path="schedule-profiles" element={<Suspense fallback={<div className="p-8">Loading schedule profiles...</div>}><ScheduleProfiles /></Suspense>} />
        <Route path="time-periods" element={<Suspense fallback={<div className="p-8">Loading time periods...</div>}><TimePeriods /></Suspense>} />
        <Route path="breaks" element={<Suspense fallback={<div className="p-8">Loading breaks...</div>}><Breaks /></Suspense>} />
        <Route path="session-types" element={<Suspense fallback={<div className="p-8">Loading session types...</div>}><SessionTypes /></Suspense>} />
        {/* Phase 5 — Subject & Teaching Requirements */}
        <Route path="teaching-requirements" element={<Suspense fallback={<div className="p-8">Loading teaching requirements...</div>}><TeachingRequirements /></Suspense>} />
        {/* Phase 6 — Batch Practicals & Combined Classes */}
        <Route path="combined-classes" element={<Suspense fallback={<div className="p-8">Loading combined classes...</div>}><CombinedClasses /></Suspense>} />
      </Route>
      </Route>
    </Routes>
  );
}

export default App;
