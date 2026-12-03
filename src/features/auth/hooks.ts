import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { authApi, usersApi } from '@/lib/api/endpoints'
import type { UpdateUserInput, User } from '@/lib/api/types'
import {
  clearSession,
  getSession,
  isExpired,
  setSession,
  updateSessionUser,
  useSession,
} from '@/lib/auth/session'
import { queryKeys } from '@/lib/query/keys'

/** Validate the stored token against the API and refresh the cached user. */
export function useSessionBootstrap(): void {
  const session = useSession()

  const { data } = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: ({ signal }) => authApi.me(signal),
    // An expired token is treated as signed out; skip the call so it does not
    // clear the session before the guard can show the expired notice.
    enabled: session !== null && !isExpired(session),
    staleTime: 60_000,
  })

  useEffect(() => {
    if (!data) return
    const current = getSession()
    if (
      current &&
      current.user.id === data.id &&
      current.user.email === data.email &&
      current.user.role === data.role
    ) {
      return
    }
    updateSessionUser(data)
  }, [data])
}

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.users.me,
    queryFn: ({ signal }) => usersApi.me(signal),
  })
}

export function useLogin() {
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authApi.login(email, password),
    onSuccess: (response) => setSession(response),
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  const session = useSession()

  return useMutation({
    mutationFn: (input: UpdateUserInput) => {
      if (!session) throw new Error('Session absente')
      return usersApi.update(session.user.id, input)
    },
    onSuccess: (user: User) => {
      queryClient.setQueryData(queryKeys.users.me, user)
      queryClient.setQueryData(queryKeys.auth.me, user)
      updateSessionUser(user)
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.root })
    },
  })
}

export function useLogout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return () => {
    clearSession()
    queryClient.clear()
    navigate('/connexion', { replace: true })
  }
}
