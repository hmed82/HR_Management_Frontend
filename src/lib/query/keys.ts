import type { ListQuery } from '@/lib/api/types'

/** Stable, serializable query keys. Always include the full list query. */
export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  departments: {
    root: ['departments'] as const,
    list: (query: ListQuery) => ['departments', 'list', query] as const,
    counts: (query: ListQuery) => ['departments', 'counts', query] as const,
    detail: (id: number) => ['departments', 'detail', id] as const,
    /** All departments, used by selects and filters. */
    options: ['departments', 'options'] as const,
  },
  employees: {
    root: ['employees'] as const,
    list: (query: ListQuery) => ['employees', 'list', query] as const,
    byDepartment: (departmentId: number, query: ListQuery) =>
      ['employees', 'by-department', departmentId, query] as const,
    detail: (id: number) => ['employees', 'detail', id] as const,
    stats: ['employees', 'stats'] as const,
    /** Lightweight list used by the time-entry employee picker. */
    options: (search: string) => ['employees', 'options', search] as const,
  },
  timeEntries: {
    root: ['time-entries'] as const,
    list: (query: ListQuery) => ['time-entries', 'list', query] as const,
    byEmployee: (employeeId: number, query: ListQuery) =>
      ['time-entries', 'by-employee', employeeId, query] as const,
    byRange: (query: unknown) => ['time-entries', 'by-range', query] as const,
    detail: (id: number) => ['time-entries', 'detail', id] as const,
    stats: ['time-entries', 'stats'] as const,
  },
  users: {
    root: ['users'] as const,
    list: (query: ListQuery) => ['users', 'list', query] as const,
    detail: (id: number) => ['users', 'detail', id] as const,
    me: ['users', 'me'] as const,
  },
} as const
