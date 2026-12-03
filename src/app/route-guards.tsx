import { useEffect } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AppShell } from '@/app/app-shell'
import { SESSION_EXPIRED_EVENT, isExpired, useSession } from '@/lib/auth/session'

/**
 * Guards every private route. A missing/expired session redirects to the login
 * page with a `from` parameter; a 401 during the session redirects too and
 * explains why.
 */
export function ProtectedLayout() {
  const session = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const authenticated = session !== null && !isExpired(session)

  useEffect(() => {
    const handler = () => {
      toast.error('Votre session a expiré. Veuillez vous reconnecter.')
      navigate('/connexion', { replace: true, state: { expired: true } })
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, handler)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handler)
  }, [navigate])

  if (!authenticated) {
    const from = `${location.pathname}${location.search}`
    const target = from && from !== '/' ? `/connexion?from=${encodeURIComponent(from)}` : '/connexion'
    return <Navigate to={target} replace />
  }

  return <AppShell />
}

/**
 * Restricts a route to `admin`. The server enforces the same rule (403); this
 * guard keeps a `user` from landing on a screen that can only fail.
 */
export function AdminRoute() {
  const session = useSession()
  if (!session) return null
  if (session.user.role !== 'admin') return <Navigate to="/403" replace />
  return <Outlet />
}


