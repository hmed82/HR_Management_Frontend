import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/lib/api/errors'

/**
 * Shared QueryClient.
 *
 * - never retry a 4xx (the contract is deterministic),
 * - retry transient failures (network / 5xx) twice,
 * - no refetch on window focus: this is a back-office, not a feed.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error instanceof ApiError) {
          if (error.status === 0 || error.status >= 500) return failureCount < 2
          return false
        }
        return failureCount < 1
      },
    },
    mutations: {
      retry: false,
    },
  },
})
