/**
 * Formatting helpers.
 *
 * Calendar dates arrive as `YYYY-MM-DD` strings. They must never go through
 * `new Date(value)` for display: that parses as UTC midnight and shows the
 * previous day in negative-offset timezones.
 */

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

/** `2026-10-20` or an ISO timestamp → `20/10/2026`. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const match = DATE_ONLY.exec(value.slice(0, 10))
  if (!match) return value
  const [, year, month, day] = match
  return `${day}/${month}/${year}`
}

/** ISO timestamp → `29/11/2026 16:23` (local time). */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date)
}

/** `09:00:00` → `09:00`. */
export function formatTime(value: string | null | undefined): string {
  if (!value) return '—'
  return value.slice(0, 5)
}

/** `09:00` or `09:00:00` → `09:00:00` (wire format). */
export function toWireTime(value: string): string {
  const trimmed = value.trim()
  if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}:00`
  if (/^\d{1}:\d{2}$/.test(trimmed)) return `0${trimmed}:00`
  return trimmed
}

/** Duration in minutes between two `HH:mm[:ss]` values, or null. */
export function durationMinutes(
  clockIn: string | null | undefined,
  clockOut: string | null | undefined,
): number | null {
  if (!clockIn || !clockOut) return null
  const start = timeToSeconds(clockIn)
  const end = timeToSeconds(clockOut)
  if (start === null || end === null || end <= start) return null
  return Math.round((end - start) / 60)
}

/** `8 h 30` / `8 h` / `—`. */
export function formatDuration(minutes: number | null): string {
  if (minutes === null || minutes < 0) return '—'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  if (rest === 0) return `${hours} h`
  return `${hours} h ${String(rest).padStart(2, '0')}`
}

export function formatDurationFromClocks(
  clockIn: string | null | undefined,
  clockOut: string | null | undefined,
): string {
  return formatDuration(durationMinutes(clockIn, clockOut))
}

export function timeToSeconds(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim())
  if (!match) return null
  const [, hours, minutes, seconds] = match
  const h = Number(hours)
  const m = Number(minutes)
  const s = Number(seconds ?? '0')
  if (h > 23 || m > 59 || s > 59) return null
  return h * 3600 + m * 60 + s
}

/** Client-side preview of the server's derived status (spec Q11). */
export function previewStatus(
  clockIn: string | null | undefined,
  clockOut: string | null | undefined,
): 'COMPLETE' | 'INCOMPLETE' | 'INVALID' {
  if (!clockIn?.trim() || !clockOut?.trim()) return 'INCOMPLETE'
  const start = timeToSeconds(clockIn)
  const end = timeToSeconds(clockOut)
  if (start === null || end === null || end <= start) return 'INVALID'
  return 'COMPLETE'
}

export function fullName(person: { firstName?: string | null; lastName?: string | null }): string {
  return [person.firstName, person.lastName].filter(Boolean).join(' ').trim()
}

export function initials(value: string): string {
  const parts = value.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : ''
  return `${first}${last}`.toUpperCase()
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('fr-FR').format(value)
}

/** Today as `YYYY-MM-DD` in local time (for date inputs, not UTC). */
export function todayISO(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
