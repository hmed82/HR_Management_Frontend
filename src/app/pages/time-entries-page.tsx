import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Clock3, FileSpreadsheet, MoreHorizontal, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ButtonLink } from '@/components/ui/button-link'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { PageHeader } from '@/components/ui/page-header'
import { Pagination } from '@/components/ui/pagination'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, ErrorState } from '@/components/ui/states'
import {
  SortableHead,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from '@/components/ui/table'
import { EmployeeCombobox } from '@/features/employees/employee-combobox'
import {
  BulkDeleteTimeEntriesDialog,
  DeleteTimeEntryDialog,
} from '@/features/time-entries/delete-time-entry-dialog'
import { useTimeEntries } from '@/features/time-entries/hooks'
import { TimeEntryFormDialog } from '@/features/time-entries/time-entry-form-dialog'
import type { ListQuery, TimeEntry } from '@/lib/api/types'
import { useCurrentUser } from '@/lib/auth/session'
import {
  formatDate,
  formatDurationFromClocks,
  formatTime,
  fullName,
} from '@/lib/format'
import { useCreateParam } from '@/lib/hooks/use-create-param'
import { useListParams } from '@/lib/hooks/use-list-params'

const LIMITS = [20, 50, 100, 200] as const

const STATUS_OPTIONS = [
  { value: 'COMPLETE', label: 'Complets' },
  { value: 'INCOMPLETE', label: 'Incomplets' },
  { value: 'INVALID', label: 'Invalides' },
] as const

function EmployeeName({ entry }: { entry: TimeEntry }) {
  if (!entry.employee) {
    return (
      <span className="text-xs text-ink-secondary" title={`Employé #${entry.employeeId}`}>
        Employé supprimé
        <span className="ml-1">#{entry.employeeId}</span>
      </span>
    )
  }
  return (
    <Link
      to={`/employes/${entry.employee.id}`}
      className="font-medium text-ink underline-offset-2 hover:text-primary hover:underline"
    >
      {fullName(entry.employee)}
    </Link>
  )
}

function EntryActions({
  entry,
  onEdit,
  onDelete,
}: {
  entry: TimeEntry
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Actions du pointage du ${formatDate(entry.date)}`}
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="z-50 min-w-40 rounded-lg border border-border bg-surface p-1 shadow-pop"
        >
          <DropdownMenu.Item
            onSelect={onEdit}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-ink outline-none data-[highlighted]:bg-muted"
          >
            <Pencil className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
            Modifier
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={onDelete}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-danger outline-none data-[highlighted]:bg-danger-soft"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Supprimer
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

export function TimeEntriesPage() {
  const user = useCurrentUser()
  const isAdmin = user?.role === 'admin'
  const list = useListParams({
    defaultLimit: 20,
    defaultSort: 'date',
    extraKeys: ['du', 'au', 'statut', 'employe'],
  })

  const du = list.extra.du ?? ''
  const au = list.extra.au ?? ''
  const invalidRange = Boolean(du && au && du > au)
  const parsedEmployeeId = Number(list.extra.employe)
  const employeeId =
    list.extra.employe && Number.isInteger(parsedEmployeeId) && parsedEmployeeId > 0
      ? parsedEmployeeId
      : null

  const dateFilters = invalidRange
    ? undefined
    : [du ? `$gte:${du}` : null, au ? `$lte:${au}` : null].filter(
        (value): value is string => value !== null,
      )

  const query: ListQuery = {
    page: list.page,
    limit: list.limit,
    sortBy: list.sortBy,
    filters: {
      date: dateFilters && dateFilters.length ? dateFilters : undefined,
      employeeId: employeeId ?? undefined,
      status: list.extra.statut || undefined,
    },
  }

  const entries = useTimeEntries(query)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<TimeEntry | null>(null)
  const [deleting, setDeleting] = useState<TimeEntry | null>(null)
  const [bulkOpen, setBulkOpen] = useState(false)

  const rows = entries.data?.data ?? []
  const meta = entries.data?.meta
  const hasFilters =
    Boolean(du) || Boolean(au) || Boolean(list.extra.statut) || Boolean(employeeId)

  const visibleIds = rows.map((entry) => entry.id)
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selected.has(id))
  const someVisibleSelected = visibleIds.some((id) => selected.has(id))

  const toggleAll = () => {
    setSelected((previous) => {
      const next = new Set(previous)
      if (allVisibleSelected) {
        for (const id of visibleIds) next.delete(id)
      } else {
        for (const id of visibleIds) next.add(id)
      }
      return next
    })
  }

  const toggleOne = (id: number) => {
    setSelected((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (entry: TimeEntry) => {
    setEditing(entry)
    setFormOpen(true)
  }

  useCreateParam(openCreate, isAdmin)

  return (
    <div className="space-y-6 pb-20">
      <PageHeader
        title="Pointages"
        description="Arrivées, départs et anomalies, par employé et par période."
        actions={
          isAdmin ? (
            <>
              <ButtonLink variant="outline" to="/pointages/import">
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                Importer un fichier
              </ButtonLink>
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Nouveau pointage
              </Button>
            </>
          ) : undefined
        }
      />

      <Card>
        <div className="space-y-3 border-b border-border p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_14rem_12rem_auto]">
            <label className="space-y-1 text-xs font-medium text-ink-secondary">
              Du
              <input
                type="date"
                value={du}
                onChange={(event) => list.setExtra('du', event.target.value)}
                className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink shadow-card focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-ink-secondary">
              Au
              <input
                type="date"
                value={au}
                onChange={(event) => list.setExtra('au', event.target.value)}
                className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink shadow-card focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
              />
            </label>
            <div className="space-y-1 text-xs font-medium text-ink-secondary">
              Employé
              <EmployeeCombobox
                label="Filtrer par employé"
                value={employeeId}
                onChange={(next) =>
                  list.setExtra('employe', next === null ? '' : String(next))
                }
                allowClear
                placeholder="Tous les employés"
              />
            </div>
            <div className="space-y-1 text-xs font-medium text-ink-secondary">
              Statut
              <Select
                value={list.extra.statut || 'all'}
                onValueChange={(value) =>
                  list.setExtra('statut', value === 'all' ? '' : value)
                }
              >
                <SelectTrigger aria-label="Filtrer par statut">
                  <SelectValue placeholder="Tous les statuts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <div className="w-28 space-y-1 text-xs font-medium text-ink-secondary">
                Par page
                <Select
                  value={String(list.limit)}
                  onValueChange={(value) => list.setLimit(Number(value))}
                >
                  <SelectTrigger aria-label="Pointages par page">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LIMITS.map((limit) => (
                      <SelectItem key={limit} value={String(limit)}>
                        {limit}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {hasFilters ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-10"
                  onClick={list.reset}
                  aria-label="Réinitialiser les filtres"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Effacer
                </Button>
              ) : null}
            </div>
          </div>

          {invalidRange ? (
            <p className="text-xs text-danger" role="alert">
              La date de début doit précéder la date de fin. Les dates ne sont pas appliquées.
            </p>
          ) : null}
        </div>

        {entries.isError ? (
          <div className="p-5">
            <ErrorState onRetry={() => void entries.refetch()} />
          </div>
        ) : entries.isPending ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-11 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Clock3 className="h-5 w-5" aria-hidden="true" />}
              title={hasFilters ? 'Aucun pointage trouvé' : 'Aucun pointage pour le moment'}
              description={
                hasFilters
                  ? 'Aucun pointage ne correspond à cette période ou à ces filtres.'
                  : 'Saisissez un premier pointage pour suivre le temps de travail.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={list.reset}>
                    Réinitialiser les filtres
                  </Button>
                ) : isAdmin ? (
                  <Button size="sm" onClick={openCreate}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Ajouter un pointage
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <TableWrapper className="hidden md:block">
              <Table>
                <TableHeader>
                  <tr>
                    {isAdmin ? (
                      <TableHead className="w-10">
                        <Checkbox
                          checked={
                            allVisibleSelected
                              ? true
                              : someVisibleSelected
                                ? 'indeterminate'
                                : false
                          }
                          onCheckedChange={toggleAll}
                          aria-label="Sélectionner tous les pointages de la page"
                        />
                      </TableHead>
                    ) : null}
                    <SortableHead
                      label="Date"
                      column="date"
                      sortBy={list.sortColumn}
                      direction={list.sortDirection}
                      onSort={list.toggleSort}
                    />
                    <TableHead>Employé</TableHead>
                    <SortableHead
                      label="Arrivée"
                      column="clockIn"
                      sortBy={list.sortColumn}
                      direction={list.sortDirection}
                      onSort={list.toggleSort}
                    />
                    <TableHead>Départ</TableHead>
                    <TableHead>Durée</TableHead>
                    <TableHead>Statut</TableHead>
                    {isAdmin ? (
                      <TableHead className="w-12">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    ) : null}
                  </tr>
                </TableHeader>
                <TableBody>
                  {rows.map((entry) => (
                    <TableRow key={entry.id} className={selected.has(entry.id) ? 'bg-primary-soft/40' : ''}>
                      {isAdmin ? (
                        <TableCell>
                          <Checkbox
                            checked={selected.has(entry.id)}
                            onCheckedChange={() => toggleOne(entry.id)}
                            aria-label={`Sélectionner le pointage du ${formatDate(entry.date)}`}
                          />
                        </TableCell>
                      ) : null}
                      <TableCell className="font-medium whitespace-nowrap">
                        {formatDate(entry.date)}
                      </TableCell>
                      <TableCell>
                        <EmployeeName entry={entry} />
                      </TableCell>
                      <TableCell className="tabular-nums">{formatTime(entry.clockIn)}</TableCell>
                      <TableCell className="tabular-nums">{formatTime(entry.clockOut)}</TableCell>
                      <TableCell className="whitespace-nowrap text-ink-secondary">
                        {formatDurationFromClocks(entry.clockIn, entry.clockOut)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={entry.status} />
                      </TableCell>
                      {isAdmin ? (
                        <TableCell className="text-right">
                          <EntryActions
                            entry={entry}
                            onEdit={() => openEdit(entry)}
                            onDelete={() => setDeleting(entry)}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrapper>

            <ul className="divide-y divide-border md:hidden">
              {rows.map((entry) => (
                <li key={entry.id} className="flex gap-3 p-4">
                  {isAdmin ? (
                    <div className="pt-1">
                      <Checkbox
                        checked={selected.has(entry.id)}
                        onCheckedChange={() => toggleOne(entry.id)}
                        aria-label={`Sélectionner le pointage du ${formatDate(entry.date)}`}
                      />
                    </div>
                  ) : null}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-ink">{formatDate(entry.date)}</p>
                        <div className="text-sm">
                          <EmployeeName entry={entry} />
                        </div>
                      </div>
                      <StatusBadge status={entry.status} />
                    </div>
                    <p className="text-xs text-ink-secondary">
                      {formatTime(entry.clockIn)} → {formatTime(entry.clockOut)} ·{' '}
                      {formatDurationFromClocks(entry.clockIn, entry.clockOut)}
                    </p>
                  </div>
                  {isAdmin ? (
                    <EntryActions
                      entry={entry}
                      onEdit={() => openEdit(entry)}
                      onDelete={() => setDeleting(entry)}
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        )}

        {meta ? (
          <Pagination
            page={meta.currentPage}
            totalPages={meta.totalPages}
            totalItems={meta.totalItems}
            itemsPerPage={meta.itemsPerPage}
            onPageChange={list.setPage}
          />
        ) : null}
      </Card>

      {isAdmin && selected.size > 0 ? (
        <div
          role="region"
          aria-label="Actions sur la sélection"
          className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 items-center gap-3 rounded-card border border-border bg-surface px-4 py-3 shadow-pop"
        >
          <span className="flex-1 text-sm font-medium text-ink">
            {selected.size} sélectionné{selected.size > 1 ? 's' : ''}
          </span>
          <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
            Désélectionner
          </Button>
          <Button variant="danger" size="sm" onClick={() => setBulkOpen(true)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Supprimer
          </Button>
        </div>
      ) : null}

      <TimeEntryFormDialog open={formOpen} onOpenChange={setFormOpen} entry={editing} />
      <DeleteTimeEntryDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        entry={deleting}
      />
      <BulkDeleteTimeEntriesDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        ids={[...selected]}
        onDeleted={() => setSelected(new Set())}
      />

    </div>
  )
}
