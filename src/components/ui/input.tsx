import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink shadow-card transition-colors',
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
