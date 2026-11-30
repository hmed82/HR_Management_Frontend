import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Toaster } from 'sonner'
import { useSessionBootstrap } from '@/features/auth/hooks'
import { queryClient } from '@/lib/query/client'

function SessionBootstrap() {
  useSessionBootstrap()
  return null
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionBootstrap />
      {children}
      <Toaster position="top-right" richColors closeButton />
    </QueryClientProvider>
  )
}
