import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminRoute, ProtectedLayout } from '@/app/route-guards'
import { ForbiddenPage } from '@/app/pages/forbidden-page'
import { LoginPage } from '@/app/pages/login-page'
import { NotFoundPage } from '@/app/pages/not-found-page'

// Public and trivial pages stay in the initial bundle; every screen with
// data-loading UI is split so the login page stays small.
const DashboardPage = lazy(() =>
  import('@/app/pages/dashboard-page').then((module) => ({ default: module.DashboardPage })),
)
const DepartmentsPage = lazy(() =>
  import('@/app/pages/departments-page').then((module) => ({ default: module.DepartmentsPage })),
)
const EmployeeDetailPage = lazy(() =>
  import('@/app/pages/employee-detail-page').then((module) => ({
    default: module.EmployeeDetailPage,
  })),
)
const EmployeesPage = lazy(() =>
  import('@/app/pages/employees-page').then((module) => ({ default: module.EmployeesPage })),
)
const ImportPage = lazy(() =>
  import('@/app/pages/import-page').then((module) => ({ default: module.ImportPage })),
)
const ProfilePage = lazy(() =>
  import('@/app/pages/profile-page').then((module) => ({ default: module.ProfilePage })),
)
const TimeEntriesPage = lazy(() =>
  import('@/app/pages/time-entries-page').then((module) => ({ default: module.TimeEntriesPage })),
)
const UsersPage = lazy(() =>
  import('@/app/pages/users-page').then((module) => ({ default: module.UsersPage })),
)

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* LoginPage itself redirects an already-authenticated visitor, so the
            `from` parameter survives the post-login navigation. */}
        <Route path="/connexion" element={<LoginPage />} />

        <Route element={<ProtectedLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="employes" element={<EmployeesPage />} />
          <Route path="employes/:id" element={<EmployeeDetailPage />} />
          <Route path="services" element={<DepartmentsPage />} />
          <Route path="pointages" element={<TimeEntriesPage />} />
          <Route element={<AdminRoute />}>
            <Route path="pointages/import" element={<ImportPage />} />
            <Route path="utilisateurs" element={<UsersPage />} />
          </Route>
          <Route path="profil" element={<ProfilePage />} />
          <Route path="403" element={<ForbiddenPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
