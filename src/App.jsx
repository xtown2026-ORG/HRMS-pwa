import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import { Toaster } from 'react-hot-toast';

import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import EmployeeDashboard from './pages/EmployeeDashboard';
import EmployeeAttendancePage from './pages/EmployeeAttendancePage';
import AttendancePage from './pages/AttendancePage';
import DailyAttendance from './pages/DailyAttendance';
import LeaveManagement from './pages/LeaveManagement';
import ChatPage from './pages/ChatPage';
import EmployeePayrollPage from './pages/EmployeePayrollPage';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import ApplyODPage from './pages/ApplyODPage';
import Loader from './components/Loader';
import UpdatePrompt from './components/pwa/UpdatePrompt';
import OfflineBanner from './components/pwa/OfflineBanner';
import InstallAppButton from './components/pwa/InstallAppButton';
import { registerServiceWorker } from './utils/registerServiceWorker';

import { clearStoredAuth, getStoredToken, getStoredUser, syncAuthHeader } from './utils/storage';
import ProtectedRoute from './components/ProtectedRoute'; // Import standalone ProtectedRoute

const getUser = () => getStoredUser();

/**
 * Pure function to determine the target path based on user role.
 * NO side effects allowed here!
 */
const roleLanding = () => {
  const user = getUser();
  const token = getStoredToken();
  
  if (!token) return '/login';
  if (!user) return '/login'; 

  const role = String(user?.role || '').toUpperCase();
  if (role === 'USER' || role === 'EMPLOYEE') return '/attendance';
  // Admin roles are not supported in PWA
  return '/login';
};

function App() {
  useEffect(() => {
    // 1. Initial cleanup: Guard against inconsistent state (Token but no User)
    // This runs only once on mount to ensure a clean app entry.
    const initialToken = getStoredToken();
    const user = getStoredUser();

    if (initialToken && !user) {
      console.warn("Auth sync: Token found but no user data. Clearing auth.");
      clearStoredAuth();
    }

    // PWA Registration
    registerServiceWorker((updateCallback) => {
      setNeedRefresh(() => updateCallback);
      setShowUpdatePrompt(true);
    });
  }, []);

  const [showUpdatePrompt, setShowUpdatePrompt] = React.useState(false);
  const [needRefresh, setNeedRefresh] = React.useState(null);

  const handleUpdate = () => {
    if (needRefresh) {
      needRefresh();
    }
    setShowUpdatePrompt(false);
  };



  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        {/* Unified Dashboard Redirect */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Navigate to={roleLanding()} replace />
            </ProtectedRoute>
          }
        />

        {/* Employee/Attendance Routes - ONLY THESE IN PWA */}
        <Route
          path="/attendance"
          element={
            <ProtectedRoute allowedRoles={['USER', 'EMPLOYEE']}>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<EmployeeDashboard />} />
          <Route path="attendance" element={<AttendancePage />} />
          <Route path="daily-status" element={<DailyAttendance />} />
          <Route path="leaves" element={<LeaveManagement />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="payroll" element={<EmployeePayrollPage />} />
          <Route path="profile" element={<Profile />} />
          <Route path="od" element={<ApplyODPage />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Navigate to={roleLanding()} replace />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to={roleLanding()} replace />} />

      </Routes>
      <Toaster position="top-right" reverseOrder={false} />
      <OfflineBanner />
      <InstallAppButton userRole={getStoredUser()?.role} />
      <UpdatePrompt 
        show={showUpdatePrompt} 
        onUpdate={handleUpdate} 
        onClose={() => setShowUpdatePrompt(false)} 
      />
    </Router>
  );
}

export default App;
