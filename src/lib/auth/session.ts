import { useSyncExternalStore } from 'react'
import type { AuthResponse, User, UserRole } from '@/lib/api/types'

/**
 * Session storage.
 *
 * The API has no refresh token (spec §1), so the session is just the access
 * token plus its decoded expiry. An expired token is treated as logged out
 * before a request is made; a 401 from the API clears it as well.
 */

const STORAGE_KEY = 'hr.session'

export interface SessionUser {
  id: number
  email: string
  role: UserRole
}

export interface Session {
  token: string
  user: SessionUser
  /** Epoch milliseconds. */
  expiresAt: number | null
}

type Listener = () => void

const listeners = new Set<Listener>()
let current: Session | null | undefined

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function decodeExpiry(token: string): number | null {
  const payload = token.split('.')[1]
  if (!payload) return null
  try {
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const parsed: unknown = JSON.parse(atob(padded))
    if (typeof parsed !== 'object' || parsed === null) return null
    const exp = (parsed as { exp?: unknown }).exp
    return typeof exp === 'number' ? exp * 1000 : null
  } catch {
    return null
  }
}

function parseSession(raw: string): Session | null {
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return null
    const { token, user, expiresAt } = value as Record<string, unknown>
    if (typeof token !== 'string' || !token) return null
    if (typeof user !== 'object' || user === null) return null
    const { id, email, role } = user as Record<string, unknown>
    if (typeof id !== 'number' || typeof email !== 'string') return null
    if (role !== 'admin' && role !== 'user') return null
    return {
      token,
      user: { id, email, role },
      expiresAt: typeof expiresAt === 'number' ? expiresAt : decodeExpiry(token),
    }
  } catch {
    return null
  }
}

function read(): Session | null {
  if (!isBrowser()) return null
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  return parseSession(raw)
}

function getCurrent(): Session | null {
  if (current === undefined) current = read()
  return current
}

function emit(): void {
  for (const listener of listeners) listener()
}

export function getSession(): Session | null {
  return getCurrent()
}

export function isExpired(session: Session, now = Date.now()): boolean {
  return session.expiresAt !== null && session.expiresAt <= now
}

/** Token for the API layer, or null when absent/expired. */
export function getToken(): string | null {
  const session = getCurrent()
  if (!session) return null
  if (isExpired(session)) return null
  return session.token
}

export function setSession(auth: AuthResponse): Session {
  const session: Session = {
    token: auth.access_token,
    user: {
      id: auth.user.id,
      email: auth.user.email,
      role: auth.user.role,
    },
    expiresAt: decodeExpiry(auth.access_token),
  }
  current = session
  if (isBrowser()) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  emit()
  return session
}

export function updateSessionUser(user: Pick<User, 'id' | 'email' | 'role'>): void {
  const session = getCurrent()
  if (!session) return
  const next: Session = {
    ...session,
    user: { id: user.id, email: user.email, role: user.role },
  }
  current = next
  if (isBrowser()) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  emit()
}

export function clearSession(): void {
  if (current === null) return
  current = null
  if (isBrowser()) window.localStorage.removeItem(STORAGE_KEY)
  emit()
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, getSession, () => null)
}

export function useCurrentUser(): SessionUser | null {
  return useSession()?.user ?? null
}

/** True when the current session exists and has not expired. */
export function useIsAuthenticated(): boolean {
  const session = useSession()
  return session !== null && !isExpired(session)
}

/** Broadcast for the shell to react to a 401 without importing the router. */
export const SESSION_EXPIRED_EVENT = 'hr:session-expired'

export function notifySessionExpired(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
  }
}
