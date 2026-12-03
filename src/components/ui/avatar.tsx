import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'

const PALETTE = [
  'bg-primary-soft text-primary',
  'bg-success-soft text-success',
  'bg-warning-soft text-warning',
  'bg-danger-soft text-danger',
  'bg-muted text-ink-secondary',
] as const

const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
} as const

function colorFor(name: string): string {
  let hash = 0
  for (const char of name) hash = (hash + char.charCodeAt(0)) % PALETTE.length
  return PALETTE[hash] ?? PALETTE[0]
}

interface AvatarProps {
  name: string
  size?: keyof typeof SIZES
  className?: string
  /**
   * Draw the initials with CSS generated content instead of a text node.
   * Use inside interactive controls whose accessible name is set via
   * `aria-label`, so the initials never count as visible text.
   */
  decorative?: boolean
}

/** Initials avatar with a stable color derived from the name. */
export function Avatar({ name, size = 'md', className, decorative = false }: AvatarProps) {
  const text = initials(name)
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none',
        SIZES[size],
        colorFor(name),
        decorative && 'avatar-initials',
        className,
      )}
      aria-hidden="true"
      {...(decorative ? { 'data-initials': text } : {})}
    >
      {decorative ? null : text}
    </span>
  )
}
