import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usersApi } from '@/lib/api/endpoints'
import type {
  CreateUserInput,
  ListQuery,
  Paginated,
  UpdateUserInput,
  User,
} from '@/lib/api/types'
import { queryKeys } from '@/lib/query/keys'

export function useUsers(query: ListQuery) {
  return useQuery<Paginated<User>>({
    queryKey: queryKeys.users.list(query),
    queryFn: ({ signal }) => usersApi.list(query, signal),
    placeholderData: (previous) => previous,
  })
}

function useInvalidateUsers() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.users.root })
  }
}

export function useCreateUser() {
  const invalidate = useInvalidateUsers()
  return useMutation({
    mutationFn: (input: CreateUserInput) => usersApi.create(input),
    onSuccess: invalidate,
  })
}

export function useUpdateUser() {
  const invalidate = useInvalidateUsers()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateUserInput }) =>
      usersApi.update(id, input),
    onSuccess: invalidate,
  })
}

export function useDeleteUser() {
  const invalidate = useInvalidateUsers()
  return useMutation({
    mutationFn: (id: number) => usersApi.remove(id),
    onSuccess: invalidate,
  })
}
