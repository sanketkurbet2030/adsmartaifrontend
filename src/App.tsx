import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import ToastContainer from './components/ui/ToastContainer';

import LandingPage from './pages/Landing/LandingPage';
import LoginPage from './pages/Auth/LoginPage';
import RegisterPage from './pages/Auth/RegisterPage';
import ForgotPasswordPage from './pages/Auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/Auth/ResetPasswordPage';
import OnboardingPage from './pages/Onboarding/OnboardingPage';

import DashboardLayout from './components/layout/DashboardLayout';
import OverviewPage from './pages/Dashboard/OverviewPage';
import BrandsPage from './pages/Brands/BrandsPage';
import CampaignsPage from './pages/Campaigns/CampaignsPage';
import UploadPage from './pages/Upload/UploadPage';
import AnalyticsPage from './pages/Analytics/AnalyticsPage';
import AlertsPage from './pages/Alerts/AlertsPage';
import RecommendationsPage from './pages/Recommendations/RecommendationsPage';
import BudgetPlannerPage from './pages/BudgetPlanner/BudgetPlannerPage';
import ForecastingPage from './pages/Forecasting/ForecastingPage';
import ReportsPage from './pages/Reports/ReportsPage';
import SettingsPage from './pages/Settings/SettingsPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, authReady, isDemoMode } = useAuth();
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#101713] text-[#A5B0A8] flex items-center justify-center text-sm">
        Initializing ADSMART AI Workspace...
      </div>
    );
  }
  if (!user && !isDemoMode) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function AuthProtectedOnly({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#101713] text-[#A5B0A8] flex items-center justify-center text-sm">
        Checking session...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <WorkspaceProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route
                path="/onboarding"
                element={
                  <AuthProtectedOnly>
                    <OnboardingPage />
                  </AuthProtectedOnly>
                }
              />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<OverviewPage />} />
                <Route path="brands" element={<BrandsPage />} />
                <Route path="campaigns" element={<CampaignsPage />} />
                <Route path="upload" element={<UploadPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="alerts" element={<AlertsPage />} />
                <Route path="recommendations" element={<RecommendationsPage />} />
                <Route path="budget" element={<BudgetPlannerPage />} />
                <Route path="forecasting" element={<ForecastingPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <ToastContainer />
        </WorkspaceProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
