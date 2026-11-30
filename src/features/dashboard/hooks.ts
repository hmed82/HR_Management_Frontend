import { useQuery } from '@tanstack/react-query'
import { departmentsApi, employeesApi, timeEntriesApi } from '@/lib/api/endpoints'
import { queryKeys } from '@/lib/query/keys'

/** Dashboard counts available to both roles (no admin-only stats endpoint). */
export function useOverviewCounts() {
  const employees = useQuery({
    queryKey: queryKeys.employees.list({ page: 1, limit: 1 }),
    queryFn: ({ signal }) => employeesApi.list({ page: 1, limit: 1 }, signal),
  })

  const departments = useQuery({
    queryKey: queryKeys.departments.counts({ page: 1, limit: 1 }),
    queryFn: ({ signal }) => departmentsApi.listWithCount({ page: 1, limit: 1 }, signal),
  })

  const timeEntries = useQuery({
    queryKey: queryKeys.timeEntries.list({ page: 1, limit: 1 }),
    queryFn: ({ signal }) => timeEntriesApi.list({ page: 1, limit: 1 }, signal),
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
