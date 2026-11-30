/**
 * Domain types for the HR API.
 *
 * Source of truth: `docs/reference/spec-v2-current.md`, verified against the
 * live backend. The generated `schema.d.ts` is kept for drift detection, but
 * Swagger does not describe the pagination envelope, the query grammar or the
 * real nullability of several fields — so the models below are explicit.
 */

export type UserRole = 'admin' | 'user'

export type TimeEntryStatus = 'COMPLETE' | 'INCOMPLETE' | 'INVALID'

/** Authenticated user, as returned by `/auth/me` and `/users/:id`. */
export interface User {
  id: number
  email: string
  name: string | null
  isActive: boolean
  role: UserRole
  createdAt: string
  updatedAt: string
}

/** Login/register response. */
export interface AuthResponse {
  access_token: string
  user: Pick<User, 'id' | 'email' | 'role'>
}

/** Department as returned by `/departments`. */
export interface Department {
  id: number
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
  /** Only present on `/departments/employee-count`. */
  employeeCount?: number
}

/** Minimal department nested in an employee. */
export interface DepartmentRef {
  id: number
  name: string
}

/** Employee as returned by the list endpoints. */
export interface Employee {
  id: number
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
  hireDate: string | null
  departmentId: number | null
  department?: DepartmentRef | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

/** Time entry. `employee` is null when the employee was soft-deleted. */
export interface TimeEntry {
  id: number
  employeeId: number
  date: string
  clockIn: string
  clockOut: string | null
  status: TimeEntryStatus
  employee?: Employee | null
  createdAt: string
  updatedAt: string
}

export interface EmployeeStats {
  total: number
  active: number
  inactive: number
  byDepartment: Array<{
    departmentId: number
    departmentName: string
    count: number
  }>
}

export interface TimeEntryStats {
  total: number
  byStatus: Array<{ status: TimeEntryStatus; count: number }>
}

/** `nestjs-paginate` envelope. `links` never contains `next` or `last`. */
export interface Paginated<T> {
  data: T[]
  meta: {
    itemsPerPage: number
    totalItems: number
    currentPage: number
    totalPages: number
    sortBy: Array<[string, 'ASC' | 'DESC']>
  }
  links: {
    first?: string
    previous?: string
    current?: string
  }
}

export interface BulkDeleteResult {
  deleted: number
  failed: number
  errors: string[]
}

export interface ImportRowError {
  employeeId: number | null
  date: string | null
  error: string
}

export interface ImportResult {
  message: string
  total: number
  imported: number
  failed: number
  errors: ImportRowError[]
}

// ---------------------------------------------------------------------------
// Request payloads
// ---------------------------------------------------------------------------

export interface LoginInput {
  email: string
  password: string
}

export interface CreateDepartmentInput {
  name: string
  description?: string
}

export type UpdateDepartmentInput = {
  name?: string
  /** `null` clears the description (empty strings are stored verbatim). */
  description?: string | null
}

export interface CreateEmployeeInput {
  firstName: string
  lastName: string
  email?: string
  phone?: string
  hireDate?: string
  departmentId: number
  isActive?: boolean
}

export interface UpdateEmployeeInput {
  firstName?: string
  lastName?: string
  email?: string | null
  phone?: string | null
  hireDate?: string | null
  departmentId?: number
  isActive?: boolean
}

export interface CreateTimeEntryInput {
  employeeId: number
  date: string
  clockIn: string
  clockOut?: string
}

export type UpdateTimeEntryInput = {
  employeeId?: number
  date?: string
  clockIn?: string
  /** `null` clears the clock-out and makes the entry `INCOMPLETE`. */
  clockOut?: string | null
}

export interface CreateUserInput {
  email: string
  password: string
  name?: string
  role?: UserRole
  isActive?: boolean
}

export type UpdateUserInput = Partial<Omit<CreateUserInput, 'email'>>

// ---------------------------------------------------------------------------
// Query grammar
// ---------------------------------------------------------------------------

export type SortDirection = 'ASC' | 'DESC'

/** A single `sortBy=column:DIR` entry. */
export type SortBy = `${string}:${SortDirection}`

export type FilterPrimitive = string | number | boolean

/**
 * `filter.<column>` values. Arrays become repeated parameters, which is how
 * `filter.date` accepts both a `$gte` and a `$lte` bound.
 */
export type Filters = Record<string, FilterPrimitive | FilterPrimitive[] | undefined>

export interface ListQuery {
  page?: number
  limit?: number
  sortBy?: SortBy | SortBy[]
  search?: string
  filters?: Filters
}

export interface DateRangeQuery {
  startDate: string
  endDate: string
  page?: number
  limit?: number
  sortBy?: SortBy | SortBy[]
}
