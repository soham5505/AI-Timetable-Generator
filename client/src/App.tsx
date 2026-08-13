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
      </Route>
      </Route>
    </Routes>
  );
}

export default App;
