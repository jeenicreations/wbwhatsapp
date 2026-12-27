import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './components/Toast';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminSettings from './pages/AdminSettings';
import BroadcastStudio from './pages/BroadcastStudio';
import EmployeePortal from './pages/EmployeePortal';

function FullScreenLoader() {
  return (
    <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-blue-500/30 border-t-emerald-400 animate-spin" />
        <p className="text-xs text-slate-400 font-medium">Loading NexusLead CRM...</p>
      </div>
    </div>
  );
}

function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, profile, loading, isAdmin } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user || !profile) return <Navigate to="/login" replace />;
  if (requireAdmin && !isAdmin) return <Navigate to="/employee" replace />;
  return children;
}

function HomeRedirect() {
  const { user, profile, loading, isAdmin } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user || !profile) return <Navigate to="/login" replace />;
  return <Navigate to={isAdmin ? '/admin' : '/employee'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminSettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/broadcasts"
              element={
                <ProtectedRoute requireAdmin>
                  <BroadcastStudio />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employee"
              element={
                <ProtectedRoute>
                  <EmployeePortal />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
