import { Skeleton } from '@/components/ui/skeleton'

/** Suspense fallback for lazily loaded pages, inside the shell. */
export function PageFallback() {
  return (
    <div className="space-y-6" aria-busy="true">
      <span className="sr-only" role="status">
        Chargement de la page…
      </span>
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-16 w-full" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-24 w-full" />
        ))}
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  )
}
