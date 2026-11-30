import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ProtectedLayout } from '@/app/route-guards'
import { DashboardPage } from '@/app/pages/dashboard-page'
import { DepartmentsPage } from '@/app/pages/departments-page'
import { ForbiddenPage } from '@/app/pages/forbidden-page'
import { LoginPage } from '@/app/pages/login-page'
import { NotFoundPage } from '@/app/pages/not-found-page'
import { ProfilePage } from '@/app/pages/profile-page'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* LoginPage itself redirects an already-authenticated visitor, so the
            `from` parameter survives the post-login navigation. */}
        <Route path="/connexion" element={<LoginPage />} />

        <Route element={<ProtectedLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="services" element={<DepartmentsPage />} />
          <Route path="profil" element={<ProfilePage />} />
          <Route path="403" element={<ForbiddenPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
