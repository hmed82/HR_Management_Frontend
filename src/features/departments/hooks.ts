import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { departmentsApi } from '@/lib/api/endpoints'
import type {
  CreateDepartmentInput,
  Department,
  ListQuery,
  Paginated,
  UpdateDepartmentInput,
} from '@/lib/api/types'
import { queryKeys } from '@/lib/query/keys'

/** List with the real employee count (`/departments/employee-count`). */
export function useDepartments(query: ListQuery) {
  return useQuery<Paginated<Department>>({
    queryKey: queryKeys.departments.counts(query),
    queryFn: ({ signal }) => departmentsApi.listWithCount(query, signal),
    placeholderData: (previous) => previous,
  })
}

/** Every department as `{ id, name }`, for selects and filters. */
export function useDepartmentOptions() {
  return useQuery({
    queryKey: queryKeys.departments.options,
    queryFn: ({ signal }) =>
      departmentsApi.list({ page: 1, limit: 100, sortBy: 'name:ASC' }, signal),
    select: (response) =>
      response.data.map((department) => ({ id: department.id, name: department.name })),
    staleTime: 5 * 60_000,
  })
}

function useInvalidateDepartments() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.departments.root })
    // Employee rows embed the department name.
    void queryClient.invalidateQueries({ queryKey: queryKeys.employees.root })
  }
}

export function useCreateDepartment() {
  const invalidate = useInvalidateDepartments()
  return useMutation({
    mutationFn: (input: CreateDepartmentInput) => departmentsApi.create(input),
    onSuccess: invalidate,
  })
}

export function useUpdateDepartment() {
  const invalidate = useInvalidateDepartments()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateDepartmentInput }) =>
      departmentsApi.update(id, input),
    onSuccess: invalidate,
  })
}

export function useDeleteDepartment() {
  const invalidate = useInvalidateDepartments()
  return useMutation({
    mutationFn: (id: number) => departmentsApi.remove(id),
    onSuccess: invalidate,
  })
}
