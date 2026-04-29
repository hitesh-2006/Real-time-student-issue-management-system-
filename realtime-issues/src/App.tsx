import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import RequireAuth from './auth/RequireAuth'
import RequireRole from './auth/RequireRole'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AnnouncementsPage from './pages/AnnouncementsPage'
import AssignStaffPage from './pages/AssignStaffPage'
import IssueDetailPage from './pages/IssueDetailPage'
import IssuesListPage from './pages/IssuesListPage'
import LoginPage from './pages/LoginPage'
import ManageUsersPage from './pages/ManageUsersPage'
import ProfilePage from './pages/ProfilePage'
import ReportIssuePage from './pages/ReportIssuePage'
import ReportsPage from './pages/ReportsPage'
import SettingsPage from './pages/SettingsPage'
import StudentHomePage from './pages/StudentHomePage'
import SystemSettingsPage from './pages/SystemSettingsPage'
import UrgentIssuesPage from './pages/UrgentIssuesPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/student"
          element={
            <RequireAuth>
              <StudentHomePage />
            </RequireAuth>
          }
        />
        <Route
          path="/student/report"
          element={
            <RequireAuth>
              <ReportIssuePage />
            </RequireAuth>
          }
        />
        <Route
          path="/student/issues"
          element={
            <RequireAuth>
              <IssuesListPage />
            </RequireAuth>
          }
        />
        <Route
          path="/student/announcements"
          element={
            <RequireAuth>
              <AnnouncementsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/student/profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/student/settings"
          element={
            <RequireAuth>
              <SettingsPage />
            </RequireAuth>
          }
        />

        <Route
          path="/admin"
          element={
            <RequireRole roles={['admin']}>
              <AdminDashboardPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/issues"
          element={
            <RequireRole roles={['admin']}>
              <IssuesListPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/urgent"
          element={
            <RequireRole roles={['admin']}>
              <UrgentIssuesPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RequireRole roles={['admin']}>
              <ManageUsersPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/assign"
          element={
            <RequireRole roles={['admin']}>
              <AssignStaffPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <RequireRole roles={['admin']}>
              <ReportsPage />
            </RequireRole>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <RequireRole roles={['admin']}>
              <SystemSettingsPage />
            </RequireRole>
          }
        />

        <Route
          path="/issues/:id"
          element={
            <RequireAuth>
              <IssueDetailPage />
            </RequireAuth>
          }
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
