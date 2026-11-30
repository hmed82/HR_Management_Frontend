import { useState } from 'react'
import { toast } from 'sonner'
import { Alert } from '@/components/ui/alert'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  useBulkDeleteTimeEntries,
  useDeleteTimeEntry,
} from '@/features/time-entries/hooks'
import { ApiError } from '@/lib/api/errors'
import type { TimeEntry } from '@/lib/api/types'
import { formatDate, formatTime, fullName } from '@/lib/format'

interface DeleteTimeEntryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  entry: TimeEntry | null
}

export function DeleteTimeEntryDialog({
  open,
  onOpenChange,
  entry,
}: DeleteTimeEntryDialogProps) {
  const remove = useDeleteTimeEntry()
  const [error, setError] = useState<string | null>(null)

  const onConfirm = async () => {
    if (!entry) return
    setError(null)
    try {
      await remove.mutateAsync(entry.id)
      toast.success('Pointage supprimé.')
      onOpenChange(false)
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        setError('Ce pointage n’existe plus. Il a peut-être déjà été supprimé.')
        return
      }
      setError(
        cause instanceof ApiError
          ? cause.messageText
          : 'La suppression a échoué. Veuillez réessayer.',
      )
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!remove.isPending) {
          if (!next) setError(null)
          onOpenChange(next)
        }
      }}
      title="Supprimer ce pointage ?"
      confirmLabel="Supprimer"
      pending={remove.isPending}
      onConfirm={() => void onConfirm()}
      description={
        <div className="space-y-3">
          {entry ? (
            <p>
              <strong className="text-ink">
                {entry.employee ? fullName(entry.employee) : `Employé #${entry.employeeId}`}
              </strong>{' '}
              — {formatDate(entry.date)}, {formatTime(entry.clockIn)} →{' '}
              {formatTime(entry.clockOut)}. Cette action est définitive.
            </p>
          ) : null}
          {error ? <Alert variant="danger">{error}</Alert> : null}
        </div>
      }
    />
  )
}

interface BulkDeleteTimeEntriesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  ids: number[]
  onDeleted?: () => void
}

export function BulkDeleteTimeEntriesDialog({
  open,
  onOpenChange,
  ids,
  onDeleted,
}: BulkDeleteTimeEntriesDialogProps) {
  const remove = useBulkDeleteTimeEntries()
  const [error, setError] = useState<string | null>(null)

  const onConfirm = async () => {
    setError(null)
    try {
      const result = await remove.mutateAsync(ids)
      if (result.failed > 0) {
        toast.warning(
          `${result.deleted} pointage${result.deleted > 1 ? 's' : ''} supprimé${
            result.deleted > 1 ? 's' : ''
          }, ${result.failed} échec${result.failed > 1 ? 's' : ''}.`,
          {
            description: result.errors.slice(0, 3).join(' · ') || undefined,
          },
        )
      } else {
        toast.success(
          `${result.deleted} pointage${result.deleted > 1 ? 's' : ''} supprimé${
            result.deleted > 1 ? 's' : ''
          }.`,
        )
      }
      onOpenChange(false)
      onDeleted?.()
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.messageText
          : 'La suppression a échoué. Veuillez réessayer.',
      )
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!remove.isPending) {
          if (!next) setError(null)
          onOpenChange(next)
        }
      }}
      title="Supprimer les pointages sélectionnés ?"
      confirmLabel={`Supprimer ${ids.length}`}
      pending={remove.isPending}
      onConfirm={() => void onConfirm()}
      description={
        <div className="space-y-3">
          <p>
            {ids.length} pointage{ids.length > 1 ? 's' : ''} sera
            {ids.length > 1 ? 'ont' : ''} définitivement supprimé
            {ids.length > 1 ? 's' : ''}. Les employés ne sont pas modifiés.
          </p>
          {error ? <Alert variant="danger">{error}</Alert> : null}
        </div>
      }
    />
  )
}
