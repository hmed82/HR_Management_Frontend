import { useCallback, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { SortBy, SortDirection } from '@/lib/api/types'

interface ListParamsOptions {
  defaultLimit?: number
  defaultSort: string
  defaultDirection?: SortDirection
  /** Extra URL parameters owned by the screen (e.g. `statut`, `service`). */
  extraKeys?: string[]
}

export interface ListParamsState {
  page: number
  limit: number
  search: string
  sortBy: SortBy
  sortColumn: string
  sortDirection: SortDirection
  extra: Record<string, string>
  setPage: (page: number) => void
  setLimit: (limit: number) => void
  setSearch: (search: string) => void
  toggleSort: (column: string) => void
  setExtra: (key: string, value: string) => void
  reset: () => void
}

function parsePositiveInt(value: string | null, fallback: number, max: number): number {
  const parsed = Number.parseInt(value ?? '', 10)
  if (!Number.isFinite(parsed) || parsed < 1) return fallback
  return Math.min(parsed, max)
}

function parseSort(value: string | null, fallback: string, fallbackDirection: SortDirection) {
  const [column, direction] = (value ?? '').split(':')
  if (!column) return { column: fallback, direction: fallbackDirection }
  return {
    column,
    direction: direction === 'ASC' || direction === 'DESC' ? direction : fallbackDirection,
  }
}

/**
 * URL-backed list state. The URL is the source of truth so filters, sorting and
 * pagination survive refresh, back/forward and sharing.
 */
export function useListParams({
  defaultLimit = 10,
  defaultSort,
  defaultDirection = 'DESC',
  extraKeys = [],
}: ListParamsOptions): ListParamsState {
  const [searchParams, setSearchParams] = useSearchParams()
  const pendingRef = useRef<URLSearchParams | null>(null)

  const page = parsePositiveInt(searchParams.get('page'), 1, 100_000)
  const limit = parsePositiveInt(searchParams.get('limit'), defaultLimit, 100)
  const search = searchParams.get('recherche') ?? ''
  const sort = parseSort(searchParams.get('tri'), defaultSort, defaultDirection)

  const extra = useMemo(() => {
    const values: Record<string, string> = {}
    for (const key of extraKeys) values[key] = searchParams.get(key) ?? ''
    return values
    // searchParams identity changes on every navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()])

  const update = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      // Two filters can change in the same tick (e.g. a date range). React
      // Router navigations do not queue like state updates, so merge onto the
      // last pending params instead of the stale location.
      const base = pendingRef.current ?? new URLSearchParams(window.location.search)
      const next = new URLSearchParams(base)
      mutate(next)
      pendingRef.current = next
      setSearchParams(next, { replace: true })
      window.setTimeout(() => {
        pendingRef.current = null
      }, 0)
    },
    [setSearchParams],
  )

  const setPage = useCallback(
    (value: number) => {
      update((params) => {
        if (value <= 1) params.delete('page')
        else params.set('page', String(value))
      })
    },
    [update],
  )

  const setLimit = useCallback(
    (value: number) => {
      update((params) => {
        if (value === defaultLimit) params.delete('limit')
        else params.set('limit', String(value))
        params.delete('page')
      })
    },
    [update, defaultLimit],
  )

  const setSearch = useCallback(
    (value: string) => {
      update((params) => {
        if (value.trim()) params.set('recherche', value)
        else params.delete('recherche')
        params.delete('page')
      })
    },
    [update],
  )

  const toggleSort = useCallback(
    (column: string) => {
      update((params) => {
        const nextDirection =
          column === sort.column ? (sort.direction === 'ASC' ? 'DESC' : 'ASC') : 'ASC'
        params.set('tri', `${column}:${nextDirection}`)
        params.delete('page')
      })
    },
    [update, sort.column, sort.direction],
  )

  const setExtra = useCallback(
    (key: string, value: string) => {
      update((params) => {
        if (value) params.set(key, value)
        else params.delete(key)
        params.delete('page')
      })
    },
    [update],
  )

  const reset = useCallback(() => {
    update((params) => {
      for (const key of ['page', 'limit', 'recherche', 'tri', ...extraKeys]) params.delete(key)
    })
  }, [update, extraKeys])

  return {
    page,
    limit,
    search,
    sortBy: `${sort.column}:${sort.direction}` as SortBy,
    sortColumn: sort.column,
    sortDirection: sort.direction,
    extra,
    setPage,
    setLimit,
    setSearch,
    toggleSort,
    setExtra,
    reset,
  }
}
