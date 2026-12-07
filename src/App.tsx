import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { DashboardLayout } from './components/DashboardLayout.tsx';

import LandingPage from './pages/LandingPage.tsx';

const BusinessModelPage = lazy(() => import('./pages/BusinessModelPage.tsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.tsx'));
const RegisterPage = lazy(() => import('./pages/RegisterPage.tsx'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.tsx'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.tsx'));
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage.tsx'));
const OnboardingWizardPage = lazy(() => import('./pages/OnboardingWizardPage.tsx'));
const OverviewPage = lazy(() => import('./pages/OverviewPage.tsx'));
const BusinessProfilePage = lazy(() => import('./pages/BusinessProfilePage.tsx'));
const ProductsPage = lazy(() => import('./pages/ProductsPage.tsx'));
const ContentStudioPage = lazy(() => import('./pages/ContentStudioPage.tsx'));
const ContentLibraryPage = lazy(() => import('./pages/ContentLibraryPage.tsx'));
const CampaignPlannerPage = lazy(() => import('./pages/CampaignPlannerPage.tsx'));
const CustomersPage = lazy(() => import('./pages/CustomersPage.tsx'));
const SegmentsPage = lazy(() => import('./pages/SegmentsPage.tsx'));
const OffersPage = lazy(() => import('./pages/OffersPage.tsx'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage.tsx'));
const AIInsightsPage = lazy(() => import('./pages/AIInsightsPage.tsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.tsx'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage.tsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.tsx'));

function FullPageLoader() {
  return (
    <div className="min-h-screen bg-[#F5F2EB] flex items-center justify-center">
      <div className="space-y-3 text-center">
        <div className="w-7 h-7 border-2 border-[#315BDB] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-medium text-[#76726A]">Loading workspace...</p>
      </div>
    </div>
  );
}

function ProtectedDashboardRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin' && !user.businessId) return <Navigate to="/admin" replace />;
  if (!user.businessId) return <Navigate to="/onboarding" replace />;
  return <DashboardLayout>{children}</DashboardLayout>;
}

function OnboardingRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.businessId) return <Navigate to="/dashboard" replace />;
  return <OnboardingWizardPage />;
}

function AdminRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageLoader />;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <AdminDashboardPage />;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<FullPageLoader />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/business-model" element={<BusinessModelPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route path="/onboarding" element={<OnboardingRoute />} />
                  <Route path="/admin" element={<AdminRoute />} />

                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedDashboardRoute>
                        <OverviewPage />
                      </ProtectedDashboardRoute>
                    }
                  />
                  <Route
                    path="/dashboard/business"
                    element={
                      <ProtectedDashboardRoute>
                        <BusinessProfilePage />
                      </ProtectedDashboardRoute>
                    }
                  />
                  <Route
                    path="/dashboard/products"
                    element={
                      <ProtectedDashboardRoute>
                        <ProductsPage />
                      </ProtectedDashboardRoute>
                    }
                  />
                  <Route
                    path="/dashboard/content-studio"
                    element={
                      <ProtectedDashboardRoute>
                        <ContentStudioPage />
                      </ProtectedDashboardRoute>
                    }
                  />
                  <Route
                    path="/dashboard/campaigns"
                    element={
                      <ProtectedDashboardRoute>
                        <CampaignPlannerPage />
                      </ProtectedDashboardRoute>
                    }
                  />
                  <Route
                    path="/dashboard/customers"
                    element={
                      <ProtectedDashboardRoute>
                        <CustomersPage />
                      </ProtectedDashboardRoute>
                    }
                  />
                  <Route
                    path="/dashboard/segments"
                    element={
                      <ProtectedDashboardRoute>
                        <SegmentsPage />
                      </ProtectedDashboardRoute>
                    }
                  />
                  <Route
                    path="/dashboard/offers"
                    element={
                      <ProtectedDashboardRoute>
                        <OffersPage />
                      </ProtectedDashboardRoute>
                    }
                  />
                  <Route
                    path="/dashboard/analytics"
                    element={
                      <ProtectedDashboardRoute>
                        <AnalyticsPage />
                      </ProtectedDashboardRoute>
                    }
                  />
                  <Route
                    path="/dashboard/insights"
                    element={
                      <ProtectedDashboardRoute>
                        <AIInsightsPage />
                      </ProtectedDashboardRoute>
                    }
                  />
                  <Route
                    path="/dashboard/library"
                    element={
                      <ProtectedDashboardRoute>
                        <ContentLibraryPage />
                      </ProtectedDashboardRoute>
                    }
                  />
                  <Route
                    path="/dashboard/settings"
                    element={
                      <ProtectedDashboardRoute>
                        <SettingsPage />
                      </ProtectedDashboardRoute>
                    }
                  />

                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
