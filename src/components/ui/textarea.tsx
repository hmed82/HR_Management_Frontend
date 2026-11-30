import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

export function Textarea({ className, rows = 4, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      rows={rows}
      className={cn(
        'w-full resize-y rounded-lg border border-border-strong bg-surface px-3 py-2 text-sm text-ink shadow-card transition-colors',
        'placeholder:text-ink-secondary',
        'focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15',
        'disabled:cursor-not-allowed disabled:bg-muted disabled:text-ink-disabled',
        'aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/15',
        className,
      )}
      {...props}
    />
  )
}
