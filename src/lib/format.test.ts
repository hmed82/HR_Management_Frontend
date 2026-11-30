import { describe, expect, it } from 'vitest'
import {
  durationMinutes,
  formatDate,
  formatDateTime,
  formatDuration,
  formatTime,
  fullName,
  initials,
  previewStatus,
  timeToSeconds,
  toWireTime,
  todayISO,
} from './format'

describe('formatDate', () => {
  it('formats calendar dates without timezone shifts', () => {
    expect(formatDate('2026-10-20')).toBe('20/10/2026')
    expect(formatDate('2026-01-02T23:30:00.000Z')).toBe('02/01/2026')
  })

  it('returns a dash for empty values', () => {
    expect(formatDate(null)).toBe('—')
    expect(formatDate(undefined)).toBe('—')
    expect(formatDate('')).toBe('—')
  })

  it('leaves unexpected formats untouched', () => {
    expect(formatDate('not-a-date')).toBe('not-a-date')
  })
})

describe('formatDateTime', () => {
  it('returns a dash for empty values', () => {
    expect(formatDateTime(null)).toBe('—')
  })

  it('returns the input when unparsable', () => {
    expect(formatDateTime('nope')).toBe('nope')
  })
})

describe('formatTime', () => {
  it('drops the seconds', () => {
    expect(formatTime('09:05:00')).toBe('09:05')
    expect(formatTime('17:30:59')).toBe('17:30')
    expect(formatTime(null)).toBe('—')
  })
})

describe('toWireTime', () => {
  it('normalizes HH:mm and H:mm to HH:mm:ss', () => {
    expect(toWireTime('09:05')).toBe('09:05:00')
    expect(toWireTime('9:05')).toBe('09:05:00')
    expect(toWireTime('09:05:30')).toBe('09:05:30')
  })
})

describe('duration', () => {
  it('computes minutes between two clock values', () => {
    expect(durationMinutes('09:00:00', '17:30:00')).toBe(510)
    expect(durationMinutes('08:00', '08:45')).toBe(45)
  })

  it('returns null for missing or inverted clocks', () => {
    expect(durationMinutes('09:00', null)).toBeNull()
    expect(durationMinutes('17:00', '09:00')).toBeNull()
    expect(durationMinutes('09:00', '09:00')).toBeNull()
  })

  it('formats durations in French', () => {
    expect(formatDuration(510)).toBe('8 h 30')
    expect(formatDuration(480)).toBe('8 h')
    expect(formatDuration(45)).toBe('45 min')
    expect(formatDuration(null)).toBe('—')
  })
})

describe('timeToSeconds', () => {
  it('accepts HH:mm and HH:mm:ss', () => {
    expect(timeToSeconds('09:00')).toBe(32_400)
    expect(timeToSeconds('09:00:30')).toBe(32_430)
  })

  it('rejects invalid values', () => {
    expect(timeToSeconds('24:00')).toBeNull()
    expect(timeToSeconds('09:60')).toBeNull()
    expect(timeToSeconds('nope')).toBeNull()
  })
})

describe('previewStatus', () => {
  it('mirrors the server derivation', () => {
    expect(previewStatus('09:00:00', '17:00:00')).toBe('COMPLETE')
    expect(previewStatus('09:00:00', null)).toBe('INCOMPLETE')
    expect(previewStatus('17:00:00', '09:00:00')).toBe('INVALID')
    expect(previewStatus('', '09:00:00')).toBe('INCOMPLETE')
  })
})

describe('names', () => {
  it('joins names and derives initials', () => {
    expect(fullName({ firstName: 'John', lastName: 'Doe' })).toBe('John Doe')
    expect(fullName({ firstName: 'John' })).toBe('John')
    expect(initials('John Doe')).toBe('JD')
    expect(initials('John')).toBe('J')
    expect(initials('  ')).toBe('?')
  })
})

describe('todayISO', () => {
  it('returns a local calendar date', () => {
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
