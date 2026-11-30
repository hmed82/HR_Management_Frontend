import { request, requestBlob, requestMultipart, toListParams } from './client'
import type {
  AuthResponse,
  BulkDeleteResult,
  CreateDepartmentInput,
  CreateEmployeeInput,
  CreateTimeEntryInput,
  CreateUserInput,
  DateRangeQuery,
  Department,
  Employee,
  EmployeeStats,
  ImportResult,
  ListQuery,
  Paginated,
  TimeEntry,
  TimeEntryStats,
  UpdateDepartmentInput,
  UpdateEmployeeInput,
  UpdateTimeEntryInput,
  UpdateUserInput,
  User,
} from './types'

/**
 * One function per API route, typed against the verified contract.
 * Nothing here invents endpoints or fields.
 */

export const authApi = {
  login(email: string, password: string, signal?: AbortSignal): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
      signal,
      onUnauthorized: 'ignore',
    })
  },

  me(signal?: AbortSignal): Promise<User> {
    return request<User>('/auth/me', { signal })
  },
}

export const departmentsApi = {
  list(query?: ListQuery, signal?: AbortSignal): Promise<Paginated<Department>> {
    return request<Paginated<Department>>('/departments', { query: toListParams(query), signal })
  },

  listWithCount(query?: ListQuery, signal?: AbortSignal): Promise<Paginated<Department>> {
    return request<Paginated<Department>>('/departments/employee-count', {
      query: toListParams(query),
      signal,
    })
  },

  get(id: number, signal?: AbortSignal): Promise<Department> {
    return request<Department>(`/departments/${id}`, { signal })
  },

  create(input: CreateDepartmentInput): Promise<Department> {
    return request<Department>('/departments', { method: 'POST', body: input })
  },

  update(id: number, input: UpdateDepartmentInput): Promise<Department> {
    return request<Department>(`/departments/${id}`, { method: 'PATCH', body: input })
  },

  remove(id: number): Promise<void> {
    return request<void>(`/departments/${id}`, { method: 'DELETE' })
  },
}

export const employeesApi = {
  list(query?: ListQuery, signal?: AbortSignal): Promise<Paginated<Employee>> {
    return request<Paginated<Employee>>('/employees', { query: toListParams(query), signal })
  },

  listByDepartment(
    departmentId: number,
    query?: ListQuery,
    signal?: AbortSignal,
  ): Promise<Paginated<Employee>> {
    return request<Paginated<Employee>>(`/employees/department/${departmentId}`, {
      query: toListParams(query),
      signal,
    })
  },

  /** No `department` relation on this route (spec Q6). */
  get(id: number, signal?: AbortSignal): Promise<Employee> {
    return request<Employee>(`/employees/${id}`, { signal })
  },

  /** Includes the `department` relation. Use this on the detail screen. */
  getWithDepartment(id: number, signal?: AbortSignal): Promise<Employee> {
    return request<Employee>(`/employees/${id}/department`, { signal })
  },

  stats(signal?: AbortSignal): Promise<EmployeeStats> {
    return request<EmployeeStats>('/employees/stats/overview', { signal })
  },

  create(input: CreateEmployeeInput): Promise<Employee> {
    return request<Employee>('/employees', { method: 'POST', body: input })
  },

  update(id: number, input: UpdateEmployeeInput): Promise<Employee> {
    return request<Employee>(`/employees/${id}`, { method: 'PATCH', body: input })
  },

  remove(id: number): Promise<void> {
    return request<void>(`/employees/${id}`, { method: 'DELETE' })
  },
}

export const timeEntriesApi = {
  list(query?: ListQuery, signal?: AbortSignal): Promise<Paginated<TimeEntry>> {
    return request<Paginated<TimeEntry>>('/time-entries', { query: toListParams(query), signal })
  },

  /** This route does not include the `employee` relation (spec Q8). */
  listByEmployee(
    employeeId: number,
    query?: ListQuery,
    signal?: AbortSignal,
  ): Promise<Paginated<TimeEntry>> {
    return request<Paginated<TimeEntry>>(`/time-entries/employee/${employeeId}`, {
      query: toListParams(query),
      signal,
    })
  },

  listByRange(query: DateRangeQuery, signal?: AbortSignal): Promise<Paginated<TimeEntry>> {
    const params = toListParams({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
    })
    return request<Paginated<TimeEntry>>('/time-entries/date-range', {
      query: { ...params, startDate: query.startDate, endDate: query.endDate },
      signal,
    })
  },

  get(id: number, signal?: AbortSignal): Promise<TimeEntry> {
    return request<TimeEntry>(`/time-entries/${id}`, { signal })
  },

  stats(signal?: AbortSignal): Promise<TimeEntryStats> {
    return request<TimeEntryStats>('/time-entries/stats/overview', { signal })
  },

  create(input: CreateTimeEntryInput): Promise<TimeEntry> {
    return request<TimeEntry>('/time-entries', { method: 'POST', body: input })
  },

  update(id: number, input: UpdateTimeEntryInput): Promise<TimeEntry> {
    return request<TimeEntry>(`/time-entries/${id}`, { method: 'PUT', body: input })
  },

  remove(id: number): Promise<void> {
    return request<void>(`/time-entries/${id}`, { method: 'DELETE' })
  },

  bulkRemove(ids: number[]): Promise<BulkDeleteResult> {
    return request<BulkDeleteResult>('/time-entries/bulk', {
      method: 'DELETE',
      body: { ids },
    })
  },

  downloadTemplate(signal?: AbortSignal) {
    return requestBlob('/time-entries/export/template', { signal })
  },

  importExcel(file: File, signal?: AbortSignal): Promise<ImportResult> {
    const formData = new FormData()
    formData.append('file', file)
    return requestMultipart<ImportResult>('/time-entries/import/excel', formData, { signal })
  },
}

export const usersApi = {
  list(query?: ListQuery, signal?: AbortSignal): Promise<Paginated<User>> {
    return request<Paginated<User>>('/users', { query: toListParams(query), signal })
  },

  me(signal?: AbortSignal): Promise<User> {
    return request<User>('/users/me', { signal })
  },

  get(id: number, signal?: AbortSignal): Promise<User> {
    return request<User>(`/users/${id}`, { signal })
  },

  create(input: CreateUserInput): Promise<User> {
    return request<User>('/users', { method: 'POST', body: input })
  },

  update(id: number, input: UpdateUserInput): Promise<User> {
    return request<User>(`/users/${id}`, { method: 'PATCH', body: input })
  },

  remove(id: number): Promise<void> {
    return request<void>(`/users/${id}`, { method: 'DELETE' })
  },
}
