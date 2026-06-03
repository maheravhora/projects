import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

// Admin pages
import Dashboard from "./pages/admin/Dashboard";
import Classes from "./pages/admin/Classes";
import Students from "./pages/admin/Students";
import ClassRequests from "./pages/admin/ClassRequests";
import AttendanceLogs from "./pages/admin/AttendanceLogs";
import UserManagement from "./pages/admin/UserManagement";
import Reports from "./pages/admin/Reports";

// User pages
import LiveAttendance from "./pages/user/LiveAttendance";
import RequestClass from "./pages/user/RequestClass";
import AttendanceHistory from "./pages/user/AttendanceHistory";

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to={user.role === "admin" ? "/admin" : "/user"} />
          ) : (
            <Login />
          )
        }
      />
      <Route
        path="/signup"
        element={
          user ? (
            <Navigate to={user.role === "admin" ? "/admin" : "/user"} />
          ) : (
            <Signup />
          )
        }
      />

      {/* Admin routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="classes" element={<Classes />} />
        <Route path="students" element={<Students />} />
        <Route path="requests" element={<ClassRequests />} />
        <Route path="attendance" element={<AttendanceLogs />} />
        <Route path="users" element={<UserManagement />} />
        <Route path="reports" element={<Reports />} />
      </Route>

      {/* User (Faculty) routes */}
      <Route
        path="/user"
        element={
          <ProtectedRoute allowedRoles={["user"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<LiveAttendance />} />
        <Route path="request-class" element={<RequestClass />} />
        <Route path="history" element={<AttendanceHistory />} />
      </Route>

      {/* Default redirect */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

import NotificationProvider from "./components/Notification";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
