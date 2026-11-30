import { describe, expect, it } from 'vitest'
import { toListParams, toSearchParams } from './client'

describe('toSearchParams', () => {
  it('skips empty values', () => {
    const params = toSearchParams({ a: 1, b: '', c: null, d: undefined, e: false })
    expect(params.toString()).toBe('a=1&e=false')
  })

  it('repeats array values', () => {
    const params = toSearchParams({ 'filter.date': ['$gte:2026-10-01', '$lte:2026-10-31'] })
    expect(params.getAll('filter.date')).toEqual(['$gte:2026-10-01', '$lte:2026-10-31'])
  })
})

describe('toListParams', () => {
  it('maps the pagination grammar', () => {
    const params = toListParams({
      page: 2,
      limit: 20,
      search: 'john',
      sortBy: 'lastName:ASC',
      filters: { departmentId: 1, isActive: 1 },
    })

    expect(params).toEqual({
      page: 2,
      limit: 20,
      search: 'john',
      sortBy: ['lastName:ASC'],
      'filter.departmentId': 1,
      'filter.isActive': 1,
    })
  })

  it('supports several sort columns and skips empty filters', () => {
    const params = toListParams({
      sortBy: ['lastName:ASC', 'firstName:DESC'],
      filters: { departmentId: undefined, isActive: 0 },
    })

    expect(params.sortBy).toEqual(['lastName:ASC', 'firstName:DESC'])
    expect(params['filter.departmentId']).toBeUndefined()
    expect(params['filter.isActive']).toBe(0)
  })

  it('returns an empty object without a query', () => {
    expect(toListParams(undefined)).toEqual({})
  })
})
