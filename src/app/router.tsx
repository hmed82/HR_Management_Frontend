import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminRoute, ProtectedLayout } from '@/app/route-guards'
import { DashboardPage } from '@/app/pages/dashboard-page'
import { DepartmentsPage } from '@/app/pages/departments-page'
import { EmployeeDetailPage } from '@/app/pages/employee-detail-page'
import { EmployeesPage } from '@/app/pages/employees-page'
import { ForbiddenPage } from '@/app/pages/forbidden-page'
import { ImportPage } from '@/app/pages/import-page'
import { LoginPage } from '@/app/pages/login-page'
import { NotFoundPage } from '@/app/pages/not-found-page'
import { ProfilePage } from '@/app/pages/profile-page'
import { TimeEntriesPage } from '@/app/pages/time-entries-page'
import { UsersPage } from '@/app/pages/users-page'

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
