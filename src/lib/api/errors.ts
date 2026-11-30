/**
 * Error normalization for the HR API.
 *
 * The backend has several error shapes (see spec §3). Everything the UI sees
 * is an `ApiError` with a flat `messages` array and, when the payload allows
 * it, per-row `errors`.
 */

export type ApiErrorKind =
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'rate-limit'
  | 'server'
  | 'network'
  | 'unknown'

interface ApiErrorOptions {
  status: number
  messages: string[]
  payload?: unknown
  retryAfter?: number
  kind?: ApiErrorKind
  cause?: unknown
}

export class ApiError extends Error {
  readonly status: number
  readonly messages: string[]
  readonly payload: unknown
  readonly retryAfter?: number
  readonly kind: ApiErrorKind

  constructor(options: ApiErrorOptions) {
    super(options.messages[0] ?? defaultMessage(options.status))
    this.name = 'ApiError'
    this.status = options.status
    this.messages = options.messages.length ? options.messages : [defaultMessage(options.status)]
    this.payload = options.payload
    this.retryAfter = options.retryAfter
    this.kind = options.kind ?? kindForStatus(options.status)
    if (options.cause !== undefined) this.cause = options.cause
  }

  get isValidation(): boolean {
    return this.kind === 'validation'
  }

  get isRateLimit(): boolean {
    return this.kind === 'rate-limit'
  }

  /** Single-line message for toasts. */
  get messageText(): string {
    return this.messages.join(' · ')
  }

  /** Per-row import errors, when the payload carries them. */
  get rowErrors(): string[] {
    const payload = this.payload
    if (!isRecord(payload) || !Array.isArray(payload.errors)) return []
    return payload.errors.map((entry) => {
      if (typeof entry === 'string') return entry
      if (isRecord(entry)) {
        const label = [entry.employeeId, entry.date].filter(Boolean).join(' · ')
        const error = typeof entry.error === 'string' ? entry.error : 'Erreur inconnue'
        return label ? `${label} — ${error}` : error
      }
      return String(entry)
    })
  }

  /** Raw import counters when the failure was a whole-batch rollback. */
  get importCounters(): { total?: number; imported?: number; failed?: number } | null {
    const payload = this.payload
    if (!isRecord(payload)) return null
    const total = typeof payload.total === 'number' ? payload.total : undefined
    const imported = typeof payload.imported === 'number' ? payload.imported : undefined
    const failed = typeof payload.failed === 'number' ? payload.failed : undefined
    if (total === undefined && imported === undefined && failed === undefined) return null
    return { total, imported, failed }
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function defaultMessage(status: number): string {
  if (status === 0) return 'Impossible de joindre le serveur.'
  if (status === 400) return 'Les données envoyées sont invalides.'
  if (status === 401) return 'Identifiants invalides ou session expirée.'
  if (status === 403) return 'Accès refusé.'
  if (status === 404) return "Cet enregistrement n'existe plus."
  if (status === 409) return 'Cette valeur est déjà utilisée.'
  if (status === 429) return 'Trop de tentatives. Veuillez patienter.'
  if (status >= 500) return 'Une erreur est survenue, veuillez réessayer.'
  return 'Une erreur est survenue.'
}

export function kindForStatus(status: number): ApiErrorKind {
  if (status === 400 || status === 422) return 'validation'
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not-found'
  if (status === 409) return 'conflict'
  if (status === 429) return 'rate-limit'
  if (status >= 500) return 'server'
  return 'unknown'
}

/** Extract every human-readable message from a Nest error payload. */
export function extractMessages(payload: unknown): string[] {
  if (typeof payload === 'string' && payload.trim()) return [payload.trim()]
  if (!isRecord(payload)) return []

  const { message, errors } = payload

  if (Array.isArray(message)) {
    const list = message.filter((item): item is string => typeof item === 'string' && item.length > 0)
    if (list.length) return list
  }
  if (typeof message === 'string' && message.trim()) return [message.trim()]
  if (Array.isArray(errors)) {
    return errors.map((item) => {
      if (typeof item === 'string') return item
      if (isRecord(item) && typeof item.error === 'string') return item.error
      return String(item)
    })
  }
  return []
}

export function apiErrorFromResponse(
  status: number,
  payload: unknown,
  retryAfterHeader?: string | null,
): ApiError {
  const retryAfter = retryAfterHeader ? Number.parseInt(retryAfterHeader, 10) : undefined
  return new ApiError({
    status,
    messages: extractMessages(payload),
    payload,
    retryAfter: Number.isFinite(retryAfter) ? retryAfter : undefined,
  })
}

export function networkError(cause: unknown): ApiError {
  return new ApiError({
    status: 0,
    messages: ['Impossible de joindre le serveur. Vérifiez votre connexion.'],
    kind: 'network',
    cause,
  })
}
