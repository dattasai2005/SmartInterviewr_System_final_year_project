import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/layout/Layout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ForgotPassword } from './pages/ForgotPassword';
import { Dashboard } from './pages/Dashboard';
import { RoleSelection } from './pages/RoleSelection';
import { InterviewRoom } from './pages/InterviewRoom';
import { Profile } from './pages/Profile';
import { Landing } from './pages/Landing';
import { FacultyDashboard } from './pages/FacultyDashboard';
import Analytics from './pages/Analytics';
import InterviewHistory from './pages/InterviewHistory';
import type { ReactNode } from 'react';

import { ErrorBoundary } from './components/ErrorBoundary';

function PrivateRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ErrorBoundary>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/dashboard" element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              } />
              <Route path="/select-role" element={
                <PrivateRoute>
                  <RoleSelection />
                </PrivateRoute>
              } />
              <Route path="/profile" element={
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              } />
              <Route path="/interview/:id" element={
                <PrivateRoute>
                  <InterviewRoom />
                </PrivateRoute>
              } />
              <Route path="/faculty-dashboard" element={
                <PrivateRoute>
                  <FacultyDashboard />
                </PrivateRoute>
              } />
              <Route path="/analytics" element={
                <PrivateRoute>
                  <Analytics />
                </PrivateRoute>
              } />
              <Route path="/history" element={
                <PrivateRoute>
                  <InterviewHistory />
                </PrivateRoute>
              } />
              <Route path="/" element={<Landing />} />
            </Route>
          </Routes>
        </ErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  );
}
