import { useEffect } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AppShell } from '@/app/app-shell'
import {
  SESSION_EXPIRED_EVENT,
  clearSession,
  isExpired,
  notifySessionExpired,
  useSession,
} from '@/lib/auth/session'

/**
 * Guards every private route. A missing/expired session redirects to the login
 * page with a `from` parameter; a 401 during the session redirects too and
 * explains why.
 */
export function ProtectedLayout() {
  const session = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const expired = session !== null && isExpired(session)
  const authenticated = session !== null && !expired

  useEffect(() => {
    const handler = () => {
      // Navigate before clearing so the login page receives the expired state.
      navigate('/connexion', { replace: true, state: { expired: true } })
      clearSession()
      toast.error('Votre session a expiré. Veuillez vous reconnecter.')
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, handler)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handler)
  }, [navigate])

  // The token carries an `exp`. Without a timer an idle tab would keep showing
  // stale data until the next request returned 401. Long-lived tokens are
  // re-armed because `setTimeout` cannot wait more than 24.8 days.
  useEffect(() => {
    if (!session || session.expiresAt === null) return
    const expiresAt = session.expiresAt
    let timer = 0
    const arm = () => {
      const remaining = expiresAt - Date.now()
      if (remaining <= 0) return
      timer = window.setTimeout(
        () => {
          if (Date.now() < expiresAt) arm()
          else notifySessionExpired()
        },
        Math.min(remaining, 2_147_483_647),
      )
    }
    arm()
    return () => window.clearTimeout(timer)
  }, [session])

  if (!authenticated) {
    if (expired) {
      return <Navigate to="/connexion" replace state={{ expired: true }} />
    }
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


