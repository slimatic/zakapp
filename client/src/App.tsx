/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 */

import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PrivacyProvider } from './contexts/PrivacyContext';
import { QueryProvider } from './services/queryClient';
import { Login } from './components/auth/Login';
import { Register } from './components/auth/Register';
import { OnboardingWizard } from './pages/onboarding/OnboardingWizard';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminRoute } from './components/auth/AdminRoute';
import { Layout } from './components/layout/Layout';
import {
  DashboardSkeleton,
  AssetListSkeleton,
  ProfileSkeleton,
  HistorySkeleton,
  PageLoadingFallback,
} from './components/common/LoadingFallback';
import InstallPrompt from './components/pwa/InstallPrompt';
import UpdateNotification from './components/pwa/UpdateNotification';

import { ErrorBoundary } from './components/common/ErrorBoundary';
import { SkipLink } from './components/common/SkipLink';
import { useSyncManager } from './hooks/useSyncManager';
import { usePrefetchPrimaryRoutes } from './hooks/usePrefetchPrimaryRoutes';
import {
  loadDashboard,
  loadAssetList,
  loadNisabYearRecords,
  loadPayments,
} from './lib/routePrefetch';
import { useMaintenanceMode } from './hooks/useMaintenanceMode';
import { ToastProvider } from './components/ui/ToastProvider';
import { MotionConfig } from 'framer-motion';
import { MaintenancePage } from './pages/MaintenancePage';

/**
 * T023 Performance Optimization: Route-Based Code Splitting
 * 
 * All non-critical routes are lazy loaded to reduce initial bundle size
 * Only authentication components are eagerly loaded for immediate access
 * 
 * Benefits:
 * - Reduced initial JS bundle by ~60-70%
 * - Faster Time to Interactive (TTI)
 * - Better First Contentful Paint (FCP)
 * - Improved Lighthouse Performance score
 * 
 * Estimated bundle size reduction:
 * - Main routes: ~200KB minified (~60KB gzipped)
 * - Tracking routes: ~150KB minified (~45KB gzipped)
 * - Total initial load: <100KB gzipped (vs ~300KB without splitting)
 */

// Core application pages - lazy loaded with context-aware skeletons
const Dashboard = lazy(loadDashboard);
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage').then(m => ({ default: m.SettingsPage })));

// Asset management pages
const AssetList = lazy(loadAssetList);
const AssetFormPage = lazy(() => import('./components/assets').then(m => ({ default: m.AssetFormPage })));
const AssetEditPage = lazy(() => import('./pages/assets/AssetEditPage').then(m => ({ default: m.AssetEditPage })));
const AssetImportExport = lazy(() => import('./components/assets').then(m => ({ default: m.AssetImportExport })));
const AssetDetails = lazy(() => import('./components/assets').then(m => ({ default: m.AssetDetails })));

// Zakat calculation and history
const ZakatCalculator = lazy(() => import('./components/zakat/ZakatCalculator').then(m => ({ default: m.ZakatCalculator })));

// Auth pages - lazy loaded as they're separate flows
const VerifyEmailPage = lazy(() => import('./pages/auth/VerifyEmailPage').then(m => ({ default: m.VerifyEmailPage })));


// Help and documentation
const GettingStarted = lazy(() => import('./components/help/GettingStarted').then(m => ({ default: m.GettingStarted })));
const KnowledgeHub = lazy(() => import('./pages/knowledge/KnowledgeHub').then(m => ({ default: m.KnowledgeHub })));
const DiagnosticsPage = lazy(() => import('./pages/DiagnosticsPage'));

// Tracking & Analytics pages - lazy loaded for optimal performance
const NisabYearRecordsPage = lazy(loadNisabYearRecords);
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));
const PaymentsPage = lazy(loadPayments);
const PaymentImportExport = lazy(() => import('./components/payments/PaymentImportExport').then(m => ({ default: m.PaymentImportExport })));
const LiabilitiesPage = lazy(() => import('./pages/LiabilitiesPage').then(m => ({ default: m.LiabilitiesPage })));
const SeederPage = lazy(() => import('./pages/SeederPage').then(m => ({ default: m.SeederPage })));


const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then(m => ({ default: m.AnalyticsPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage').then(m => ({ default: m.PrivacyPolicyPage })));
// const ComparisonPage = lazy(() => import('./pages/ComparisonPage').then(m => ({ default: m.ComparisonPage })));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard }))); // Admin

/**
 * SyncManager Component - must be inside AuthProvider to access user context.
 * Handles per-user sync lifecycle.
 */
function SyncManager() {
  useSyncManager();
  return null; // This component only manages side effects
}

/**
 * Warm the primary route chunks once the first screen is idle, so the first
 * navigation between Home, Wealth, Zakat and Payments does not wait on a
 * download. Signed-out visitors skip it.
 */
function RoutePrefetch() {
  const { isAuthenticated } = useAuth();
  usePrefetchPrimaryRoutes(isAuthenticated);
  return null;
}


/**
 * Route-level Suspense keyed by pathname. React Router v7 wraps navigations in
 * startTransition, so a reused Suspense boundary keeps the previous page on
 * screen until the lazy chunk resolves (observed: navigation looked stuck on
 * Dashboard even after the chunk loaded). A fresh boundary per path commits the
 * loading state at once.
 */
function PageSuspense({ fallback, children }: { fallback: React.ReactNode; children: React.ReactNode }) {
  const location = useLocation();
  return (
    <Suspense key={location.pathname} fallback={fallback}>
      {children}
    </Suspense>
  );
}

function App() {
  // Check maintenance mode before rendering app
  const { isMaintenanceMode, isLoading } = useMaintenanceMode();

  // Show loading state while checking maintenance status
  if (isLoading) {
    return <PageLoadingFallback />;
  }

  // Show maintenance page if enabled
  if (isMaintenanceMode) {
    return <MaintenancePage />;
  }

  // Normal app flow
  return (
    <MotionConfig reducedMotion="user">
    <ToastProvider>
      <QueryProvider>
        <AuthProvider>
          <PrivacyProvider>
            <SyncManager />
            <RoutePrefetch />
            <Router>
              <ErrorBoundary>
                <div className="App">
                  <SkipLink />
                  <Routes>
                    {/* Auth routes - eagerly loaded */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/verify-email" element={<VerifyEmailPage />} />


                    {/* Onboarding */}
                    <Route
                      path="/onboarding"
                      element={
                        <ProtectedRoute>
                          <OnboardingWizard />
                        </ProtectedRoute>
                      }
                    />

                    {/* Dashboard - lazy loaded with custom skeleton */}
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<DashboardSkeleton />}>
                              <Dashboard />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />

                    {/* Asset routes - lazy loaded with asset list skeleton */}
                    <Route
                      path="/assets"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<AssetListSkeleton />}>
                              <AssetList />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/assets/new"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<PageLoadingFallback />}>
                              <AssetFormPage />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/assets/import-export"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<PageLoadingFallback />}>
                              <AssetImportExport />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/assets/:id"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<PageLoadingFallback />}>
                              <AssetDetails />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/assets/:id/edit"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<PageLoadingFallback />}>
                              <AssetEditPage />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />

                    {/* Standalone Zakat Calculator (quick-mode) */}
                    <Route
                      path="/calculator"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<PageLoadingFallback />}>
                              <ZakatCalculator />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />

                    {/* Help - lazy loaded */}
                    <Route
                      path="/help"
                      element={
                        <Layout>
                          <PageSuspense fallback={<PageLoadingFallback />}>
                            <GettingStarted />
                          </PageSuspense>
                        </Layout>
                      }
                    />

                    {/* Knowledge Hub / Ilm Hub */}
                    <Route
                      path="/learn"
                      element={
                        <Layout>
                          <PageSuspense fallback={<PageLoadingFallback />}>
                            <KnowledgeHub />
                          </PageSuspense>
                        </Layout>
                      }
                    />

                    {/* System Diagnostics - authenticated only; hidden from nav for non-admins */}
                    <Route
                      path="/diagnostics"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<PageLoadingFallback />}>
                              <DiagnosticsPage />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />



                    {/* User routes - lazy loaded with profile skeleton */}
                    <Route
                      path="/profile"
                      element={<Navigate to="/settings" replace />}
                    />
                    <Route
                      path="/settings"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<ProfileSkeleton />}>
                              <SettingsPage />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />

                    {/* Nisab Year Records - lazy loaded with history skeleton */}
                    <Route
                      path="/nisab-year-records"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<HistorySkeleton />}>
                              <NisabYearRecordsPage />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />

                    {/* Nisab Records alias for simplified navigation */}
                    <Route
                      path="/nisab-records/:id"
                      element={<Navigate to="/nisab-records" replace />}
                    />
                    <Route
                      path="/nisab-records"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<HistorySkeleton />}>
                              <NisabYearRecordsPage />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />

                    {/* Payments Page */}
                    <Route
                      path="/payments"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<HistorySkeleton />}>
                              <PaymentsPage />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />

                    {/* Liabilities Page */}
                    <Route
                      path="/liabilities"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<AssetListSkeleton />}>
                              <LiabilitiesPage />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/payments/import-export"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<PageLoadingFallback />}>
                              <PaymentImportExport />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />

                    {/* Analytics Page */}
                    <Route
                      path="/analytics"
                      element={
                        <ProtectedRoute>
                          <Layout>
                            <PageSuspense fallback={<HistorySkeleton />}>
                              <AnalyticsPage />
                            </PageSuspense>
                          </Layout>
                        </ProtectedRoute>
                      }
                    />

                    {/* Admin Dashboard */}
                    <Route
                      path="/admin"
                      element={
                        <AdminRoute>
                          <Layout>
                            <PageSuspense fallback={<DashboardSkeleton />}>
                              <AdminDashboard />
                            </PageSuspense>
                          </Layout>
                        </AdminRoute>
                      }
                    />

                    {/* Stress Test Seeder - admin only, dev tool */}
                    <Route
                      path="/seeder"
                      element={
                        <AdminRoute>
                          <Layout>
                            <PageSuspense fallback={<PageLoadingFallback />}>
                              <SeederPage />
                            </PageSuspense>
                          </Layout>
                        </AdminRoute>
                      }
                    />

                    {/* Privacy Policy - public, but inside the shell so it reads
                        as part of the app rather than a detached document.
                        /help and /learn are public + Layout; /diagnostics is authenticated. */}
                    <Route
                      path="/privacy-policy"
                      element={
                        <PageSuspense fallback={<PageLoadingFallback />}>
                          <Layout>
                            <PrivacyPolicyPage />
                          </Layout>
                        </PageSuspense>
                      }
                    />




                    {/* 404 catch-all — must stay last. Wrapped in <Layout> like
                        every other page: drawn outside the shell it rendered no
                        header, footer or #main-content, so the skip link pointed
                        at a target that did not exist. */}
                    <Route
                      path="*"
                      element={
                        <Layout>
                          <PageSuspense fallback={<PageLoadingFallback />}>
                            <NotFoundPage />
                          </PageSuspense>
                        </Layout>
                      }
                    />

                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  </Routes>

                  {/* PWA Features: Install prompt and update notification */}
                  <InstallPrompt />
                  <UpdateNotification />


                </div>
              </ErrorBoundary>
            </Router>
          </PrivacyProvider>
        </AuthProvider>
      </QueryProvider>
    </ToastProvider>
    </MotionConfig>
  );
}

export default App;
