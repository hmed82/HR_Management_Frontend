import { Clock3, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, ErrorState } from '@/components/ui/states'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from '@/components/ui/table'
import { DeleteTimeEntryDialog } from './delete-time-entry-dialog'
import { useTimeEntries } from './hooks'
import { TimeEntryFormDialog } from './time-entry-form-dialog'
import type { TimeEntry } from '@/lib/api/types'
import { formatDate, formatDurationFromClocks, formatTime } from '@/lib/format'

const PAGE_SIZE = 10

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

interface EmployeeTimeEntriesProps {
  employeeId: number
  isAdmin: boolean
}

/** The “Pointages” tab of the employee detail: the main list scoped to one employee. */
export function EmployeeTimeEntries({ employeeId, isAdmin }: EmployeeTimeEntriesProps) {
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<TimeEntry | null>(null)
  const [deleting, setDeleting] = useState<TimeEntry | null>(null)

  const entries = useTimeEntries({
    page,
    limit: PAGE_SIZE,
    sortBy: 'date:DESC',
    filters: { employeeId },
  })

  const rows = entries.data?.data ?? []
  const meta = entries.data?.meta

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (entry: TimeEntry) => {
    setEditing(entry)
    setFormOpen(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-secondary">
          {meta
            ? `${meta.totalItems} pointage${meta.totalItems > 1 ? 's' : ''} enregistré${
                meta.totalItems > 1 ? 's' : ''
              }`
            : 'Chargement des pointages…'}
        </p>
        {isAdmin ? (
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Ajouter un pointage
          </Button>
        ) : null}
      </div>

      {entries.isError ? (
        <ErrorState onRetry={() => void entries.refetch()} />
      ) : entries.isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-11 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Clock3 className="h-5 w-5" aria-hidden="true" />}
          title="Aucun pointage"
          description="Aucun pointage n’est encore enregistré pour cet employé."
          action={
            isAdmin ? (
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Ajouter un pointage
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <TableWrapper>
            <Table>
              <TableHeader>
                <tr>
                  <TableHead>Date</TableHead>
                  <TableHead>Arrivée</TableHead>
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
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {formatDate(entry.date)}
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

          {meta ? (
            <Pagination
              page={meta.currentPage}
              totalPages={meta.totalPages}
              totalItems={meta.totalItems}
              itemsPerPage={meta.itemsPerPage}
              onPageChange={setPage}
            />
          ) : null}
        </>
      )}

      <TimeEntryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        entry={editing}
        defaultEmployeeId={employeeId}
      />
      <DeleteTimeEntryDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        entry={deleting}
      />
    </div>
  )
}
