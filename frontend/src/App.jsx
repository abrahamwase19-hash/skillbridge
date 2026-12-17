import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { ToastProvider } from './context/ToastContext';

import AdminDashboardPage from './pages/AdminDashboardPage';
import BrowseItemsPage from './pages/BrowseItemsPage';
import ItemDetailsPage from './pages/ItemDetailsPage';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import NotificationsPage from './pages/NotificationsPage';
import OwnershipClaimPage from './pages/OwnershipClaimPage';
import PossibleMatchesPage from './pages/PossibleMatchesPage';
import RegisterPage from './pages/RegisterPage';
import ReportFoundItemPage from './pages/ReportFoundItemPage';
import ReportLostItemPage from './pages/ReportLostItemPage';
import ReportManagementPage from './pages/ReportManagementPage';
import UserDashboardPage from './pages/UserDashboardPage';
import UserManagementPage from './pages/UserManagementPage';
import UserProfilePage from './pages/UserProfilePage';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <NotificationProvider>
              <Layout>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/browse" element={<BrowseItemsPage />} />
                  <Route path="/items/:type/:id" element={<ItemDetailsPage />} />

                  {/* Authenticated User Routes */}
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
              </Layout>
            </NotificationProvider>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
