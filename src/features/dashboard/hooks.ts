import { useQuery } from '@tanstack/react-query'
import { departmentsApi, employeesApi, timeEntriesApi } from '@/lib/api/endpoints'
import type { EmployeeStats, TimeEntryStats } from '@/lib/api/types'
import { queryKeys } from '@/lib/query/keys'

/** Dashboard counts available to both roles (no admin-only stats endpoint). */
export function useOverviewCounts(enabled = true) {
  const employees = useQuery({
    queryKey: queryKeys.employees.list({ page: 1, limit: 1 }),
    queryFn: ({ signal }) => employeesApi.list({ page: 1, limit: 1 }, signal),
    enabled,
  })

  const departments = useQuery({
    queryKey: queryKeys.departments.counts({ page: 1, limit: 1 }),
    queryFn: ({ signal }) => departmentsApi.listWithCount({ page: 1, limit: 1 }, signal),
    enabled,
  })

  const timeEntries = useQuery({
    queryKey: queryKeys.timeEntries.list({ page: 1, limit: 1 }),
    queryFn: ({ signal }) => timeEntriesApi.list({ page: 1, limit: 1 }, signal),
    enabled,
  })

  return {
    employees: employees.data?.meta.totalItems,
    departments: departments.data?.meta.totalItems,
    timeEntries: timeEntries.data?.meta.totalItems,
    isLoading: employees.isPending || departments.isPending || timeEntries.isPending,
    isError: employees.isError || departments.isError || timeEntries.isError,
    refetch: () => {
      void employees.refetch()
      void departments.refetch()
      void timeEntries.refetch()
    },
  }
}

/** Admin-only aggregate: totals plus the per-department breakdown. */
export function useEmployeeStats(enabled: boolean) {
  return useQuery<EmployeeStats>({
    queryKey: queryKeys.employees.stats,
    queryFn: ({ signal }) => employeesApi.stats(signal),
    enabled,
  })
}

/** Admin-only aggregate: total plus counts by derived status. */
export function useTimeEntryStats(enabled: boolean) {
  return useQuery<TimeEntryStats>({
    queryKey: queryKeys.timeEntries.stats,
    queryFn: ({ signal }) => timeEntriesApi.stats(signal),
    enabled,
  })
}

/** Departments with their headcount, readable by both roles. */
export function useDepartmentCounts() {
  return useQuery({
    queryKey: queryKeys.departments.counts({ page: 1, limit: 100 }),
    queryFn: ({ signal }) =>
      departmentsApi.listWithCount({ page: 1, limit: 100, sortBy: 'name:ASC' }, signal),
  })
}
