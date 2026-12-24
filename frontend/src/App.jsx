import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { ToastProvider } from './context/ToastContext';

const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const BrowseItemsPage = lazy(() => import('./pages/BrowseItemsPage'));
const EditReportPage = lazy(() => import('./pages/EditReportPage'));
const ItemDetailsPage = lazy(() => import('./pages/ItemDetailsPage'));
const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const OwnershipClaimPage = lazy(() => import('./pages/OwnershipClaimPage'));
const PossibleMatchesPage = lazy(() => import('./pages/PossibleMatchesPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ReportFoundItemPage = lazy(() => import('./pages/ReportFoundItemPage'));
const ReportLostItemPage = lazy(() => import('./pages/ReportLostItemPage'));
const ReportManagementPage = lazy(() => import('./pages/ReportManagementPage'));
const UserDashboardPage = lazy(() => import('./pages/UserDashboardPage'));
const UserManagementPage = lazy(() => import('./pages/UserManagementPage'));
const UserProfilePage = lazy(() => import('./pages/UserProfilePage'));

function PageFallback() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="card h-64 animate-pulse bg-slate-100" />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <NotificationProvider>
              <Layout>
                <Suspense fallback={<PageFallback />}>
                  <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/browse" element={<BrowseItemsPage />} />
                    <Route path="/items/:type/:id" element={<ItemDetailsPage />} />

                    {/* Authenticated User Routes */}
                    <Route
                      path="/items/:type/:id/edit"
                      element={
                        <ProtectedRoute>
                          <EditReportPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <UserDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/report-lost"
                      element={
                        <ProtectedRoute>
                          <ReportLostItemPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/report-found"
                      element={
                        <ProtectedRoute>
                          <ReportFoundItemPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/matches"
                      element={
                        <ProtectedRoute>
                          <PossibleMatchesPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/claims"
                      element={
                        <ProtectedRoute>
                          <OwnershipClaimPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/claims/new/:foundItemId"
                      element={
                        <ProtectedRoute>
                          <OwnershipClaimPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/notifications"
                      element={
                        <ProtectedRoute>
                          <NotificationsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <UserProfilePage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Moderator & Admin Routes */}
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute roles={['admin', 'moderator']}>
                          <AdminDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/reports"
                      element={
                        <ProtectedRoute roles={['admin', 'moderator']}>
                          <ReportManagementPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/users"
                      element={
                        <ProtectedRoute roles={['admin']}>
                          <UserManagementPage />
                        </ProtectedRoute>
                      }
                    />

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </Layout>
            </NotificationProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
