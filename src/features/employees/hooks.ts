import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { employeesApi } from '@/lib/api/endpoints'
import type {
  CreateEmployeeInput,
  Employee,
  ListQuery,
  Paginated,
  UpdateEmployeeInput,
} from '@/lib/api/types'
import { queryKeys } from '@/lib/query/keys'

export function useEmployees(query: ListQuery) {
  return useQuery<Paginated<Employee>>({
    queryKey: queryKeys.employees.list(query),
    queryFn: ({ signal }) => employeesApi.list(query, signal),
    placeholderData: (previous) => previous,
  })
}

/** Detail with the `department` relation (the plain `/employees/:id` lacks it). */
export function useEmployee(id: number) {
  return useQuery<Employee>({
    queryKey: queryKeys.employees.detail(id),
    queryFn: ({ signal }) => employeesApi.getWithDepartment(id, signal),
    enabled: Number.isInteger(id) && id > 0,
  })
}

/**
 * Lightweight picker data. Only active employees are useful for new entries,
 * but the search still runs server-side so it stays correct with > 100 rows.
 */
export function useEmployeeOptions(search: string) {
  return useQuery<Paginated<Employee>>({
    queryKey: queryKeys.employees.options(search),
    queryFn: ({ signal }) =>
      employeesApi.list(
        {
          page: 1,
          limit: 20,
          search: search.trim() || undefined,
          sortBy: 'lastName:ASC',
          filters: { isActive: 1 },
        },
        signal,
      ),
    staleTime: 60_000,
  })
}

function useInvalidateEmployees() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.employees.root })
    // Department counts and time-entry employee names change too.
    void queryClient.invalidateQueries({ queryKey: queryKeys.departments.root })
    void queryClient.invalidateQueries({ queryKey: queryKeys.timeEntries.root })
  }
}

export function useCreateEmployee() {
  const invalidate = useInvalidateEmployees()
  return useMutation({
    mutationFn: (input: CreateEmployeeInput) => employeesApi.create(input),
    onSuccess: invalidate,
  })
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateEmployees()

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateEmployeeInput }) =>
      employeesApi.update(id, input),
    onSuccess: (employee) => {
      // The PATCH response has no `department`; merge to keep the relation.
      queryClient.setQueryData<Employee>(queryKeys.employees.detail(employee.id), (previous) =>
        previous ? { ...previous, ...employee } : employee,
      )
      invalidate()
    },
  })
}

export function useDeleteEmployee() {
  const invalidate = useInvalidateEmployees()
  return useMutation({
    mutationFn: (id: number) => employeesApi.remove(id),
    onSuccess: invalidate,
  })
}
