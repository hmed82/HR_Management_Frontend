import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

/** Horizontally scrollable table frame used by every list screen. */
export function TableWrapper({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('w-full overflow-x-auto', className)} {...props} />
}

export function Table({ className, ...props }: ComponentProps<'table'>) {
  return <table className={cn('w-full border-collapse text-sm', className)} {...props} />
}

export function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return <thead className={cn('bg-muted/60', className)} {...props} />
}

export function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return <tbody className={cn('divide-y divide-border', className)} {...props} />
}

export function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return <tr className={cn('transition-colors hover:bg-muted/40', className)} {...props} />
}

export function TableHead({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      scope="col"
      className={cn(
        'px-4 py-3 text-left text-xs font-medium tracking-wide text-ink-secondary uppercase',
        className,
      )}
      {...props}
    />
  )
}

export function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cn('px-4 py-3 align-middle text-ink', className)} {...props} />
}

interface SortableHeadProps extends ComponentProps<'th'> {
  label: string
  /** The API column name, e.g. `name`. */
  column: string
  sortBy: string | null
  direction: 'ASC' | 'DESC'
  onSort: (column: string) => void
}

/** A column header that cycles ASC → DESC → unsorted. */
export function SortableHead({
  label,
  column,
  sortBy,
  direction,
  onSort,
  className,
  ...props
}: SortableHeadProps) {
  const active = sortBy === column
  const Icon = !active ? ArrowUpDown : direction === 'ASC' ? ArrowUp : ArrowDown
  const ariaSort = active ? (direction === 'ASC' ? 'ascending' : 'descending') : 'none'

  return (
    <TableHead aria-sort={ariaSort} className={className} {...props}>
      <button
        type="button"
        onClick={() => onSort(column)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-sm uppercase hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
          active ? 'text-ink' : 'text-ink-secondary',
        )}
      >
        {label}
        <Icon className={cn('h-3.5 w-3.5', active ? 'text-primary' : 'text-ink-disabled')} aria-hidden="true" />
      </button>
    </TableHead>
  )
}
