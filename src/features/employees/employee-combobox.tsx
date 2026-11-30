import * as Popover from '@radix-ui/react-popover'
import { Check, ChevronDown, Search, UserRound } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { useDebouncedValue } from '@/lib/hooks/use-debounced-value'
import { fullName } from '@/lib/format'
import { useEmployeeOptions } from './hooks'

interface EmployeeComboboxProps {
  id?: string
  value: number | null
  onChange: (id: number | null) => void
  /** Shown when the selected employee is not in the current search results. */
  selectedLabel?: string
  placeholder?: string
  label: string
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
  /** Adds a “Tous les employés” entry that clears the selection. */
  allowClear?: boolean
}

/**
 * Searchable employee picker. Search runs server-side (debounced), so it works
 * with more than the 100 rows the API can return in one page.
 */
export function EmployeeCombobox({
  id,
  value,
  onChange,
  selectedLabel,
  placeholder = 'Sélectionner un employé',
  label,
  disabled,
  invalid,
  describedBy,
  allowClear = false,
}: EmployeeComboboxProps) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounced = useDebouncedValue(search, 300)
  const employees = useEmployeeOptions(debounced)

  const options = useMemo(() => employees.data?.data ?? [], [employees.data])
  const selected = options.find((employee) => employee.id === value)
  const display =
    selectedLabel ?? (selected ? fullName(selected) : value ? `Employé #${value}` : null)

  const choose = (next: number | null) => {
    onChange(next)
    setOpen(false)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const clearOffset = allowClear ? 1 : 0
    const total = options.length + clearOffset

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => (total === 0 ? 0 : (index + 1) % total))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => (total === 0 ? 0 : (index - 1 + total) % total))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (allowClear && activeIndex === 0) {
        choose(null)
        return
      }
      const employee = options[activeIndex - clearOffset]
      if (employee) choose(employee.id)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(Math.max(0, total - 1))
    }
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setSearch('')
          setActiveIndex(0)
          window.setTimeout(() => inputRef.current?.focus(), 0)
        }
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={label}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          className={cn(
            'flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border-strong bg-surface px-3 text-left text-sm shadow-card transition-colors',
            display ? 'text-ink' : 'text-ink-secondary',
            'hover:bg-muted/50 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none',
            'disabled:cursor-not-allowed disabled:bg-muted disabled:text-ink-disabled',
            'aria-[invalid=true]:border-danger',
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <UserRound className="h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />
            <span className="truncate">{display ?? placeholder}</span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          className="z-50 w-[min(22rem,calc(100vw-2rem))] rounded-lg border border-border bg-surface p-1 shadow-pop"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <div className="relative border-b border-border p-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-secondary"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setActiveIndex(0)
              }}
              onKeyDown={onKeyDown}
              placeholder="Rechercher par nom ou e-mail…"
              aria-label="Rechercher un employé"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                allowClear && activeIndex === 0
                  ? `${listId}-all`
                  : options[activeIndex - (allowClear ? 1 : 0)]
                    ? `${listId}-${options[activeIndex - (allowClear ? 1 : 0)]!.id}`
                    : undefined
              }
              className="h-9 w-full rounded-md bg-transparent pr-2 pl-8 text-sm text-ink placeholder:text-ink-secondary focus:outline-none"
            />
          </div>

          <ul id={listId} role="listbox" aria-label="Employés" className="max-h-64 overflow-y-auto p-1">
            {allowClear ? (
              <li
                id={`${listId}-all`}
                role="option"
                aria-selected={value === null}
                className={cn(
                  'flex cursor-pointer items-center justify-between rounded-md px-2 py-2 text-sm',
                  activeIndex === 0 ? 'bg-muted text-ink' : 'text-ink-secondary',
                )}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(null)}
              >
                Tous les employés
                {value === null ? <Check className="h-4 w-4 text-primary" aria-hidden="true" /> : null}
              </li>
            ) : null}

            {employees.isPending ? (
              <li className="px-2 py-3 text-sm text-ink-secondary">Chargement…</li>
            ) : employees.isError ? (
              <li className="px-2 py-3 text-sm text-danger">Impossible de charger les employés.</li>
            ) : options.length === 0 ? (
              <li className="px-2 py-3 text-sm text-ink-secondary">
                Aucun employé actif ne correspond.
              </li>
            ) : (
              options.map((employee, index) => {
                const name = fullName(employee)
                const isActive = index + (allowClear ? 1 : 0) === activeIndex
                return (
                  <li
                    key={employee.id}
                    id={`${listId}-${employee.id}`}
                    role="option"
                    aria-selected={employee.id === value}
                    className={cn(
                      'flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-2 text-sm',
                      isActive ? 'bg-muted' : '',
                    )}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose(employee.id)}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-ink">{name}</span>
                      {employee.email ? (
                        <span className="block truncate text-xs text-ink-secondary">
                          {employee.email}
                        </span>
                      ) : null}
                    </span>
                    {employee.id === value ? (
                      <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    ) : null}
                  </li>
                )
              })
            )}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
