import { describe, expect, it } from 'vitest'
import { ApiError, apiErrorFromResponse, extractMessages, networkError } from './errors'

describe('extractMessages', () => {
  it('reads class-validator arrays', () => {
    expect(
      extractMessages({
        statusCode: 400,
        message: ['firstName must be longer than or equal to 2 characters'],
      }),
    ).toEqual(['firstName must be longer than or equal to 2 characters'])
  })

  it('reads business strings', () => {
    expect(extractMessages({ statusCode: 400, message: 'Cannot delete department.' })).toEqual([
      'Cannot delete department.',
    ])
  })

  it('keeps the summary and exposes row errors separately', () => {
    const payload = {
      statusCode: 400,
      message: 'Excel file contains invalid data',
      errors: ['Row 2: Date is required', 'Row 5: Invalid Clock In format'],
    }
    expect(extractMessages(payload)).toEqual(['Excel file contains invalid data'])
    expect(apiErrorFromResponse(400, payload).rowErrors).toEqual([
      'Row 2: Date is required',
      'Row 5: Invalid Clock In format',
    ])
  })

  it('returns nothing for unknown payloads', () => {
    expect(extractMessages(null)).toEqual([])
    expect(extractMessages({})).toEqual([])
  })
})

describe('apiErrorFromResponse', () => {
  it('parses Retry-After', () => {
    const error = apiErrorFromResponse(429, { statusCode: 429, message: 'Too Many Requests' }, '60')
    expect(error.kind).toBe('rate-limit')
    expect(error.retryAfter).toBe(60)
    expect(error.isRateLimit).toBe(true)
  })

  it('falls back to a French message', () => {
    const error = apiErrorFromResponse(500, null)
    expect(error.messages[0]).toContain('erreur')
  })

  it('exposes import row errors as strings', () => {
    const error = apiErrorFromResponse(400, {
      message: 'Bulk import failed: no rows were imported',
      total: 3,
      imported: 0,
      failed: 3,
      errors: [{ employeeId: 4, date: '2026-01-02', error: 'Duplicate entry' }],
    })

    expect(error.rowErrors).toEqual(['4 · 2026-01-02 — Duplicate entry'])
    expect(error.importCounters).toEqual({ total: 3, imported: 0, failed: 3 })
  })
})

describe('networkError', () => {
  it('is a status-0 network error', () => {
    const error = networkError(new TypeError('failed'))
    expect(error.status).toBe(0)
    expect(error.kind).toBe('network')
    expect(error).toBeInstanceOf(ApiError)
  })
})
