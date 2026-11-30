import { useState } from 'react'
import { toast } from 'sonner'
import { Alert } from '@/components/ui/alert'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useDeleteEmployee } from '@/features/employees/hooks'
import { ApiError } from '@/lib/api/errors'
import type { Employee } from '@/lib/api/types'
import { fullName } from '@/lib/format'

interface DeleteEmployeeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  employee: Employee | null
  /** Called after a successful delete (e.g. navigate back to the list). */
  onDeleted?: () => void
}

export function DeleteEmployeeDialog({
  open,
  onOpenChange,
  employee,
  onDeleted,
}: DeleteEmployeeDialogProps) {
  const remove = useDeleteEmployee()
  const [error, setError] = useState<string | null>(null)
  const name = employee ? fullName(employee) : ''

  const onConfirm = async () => {
    if (!employee) return
    setError(null)
    try {
      await remove.mutateAsync(employee.id)
      toast.success(`L’employé « ${name} » a été supprimé.`)
      onOpenChange(false)
      onDeleted?.()
    } catch (cause) {
      if (!(cause instanceof ApiError)) {
        setError('La suppression a échoué. Veuillez réessayer.')
        return
      }
      if (cause.status === 404) {
        setError('Cet employé n’existe plus. Il a peut-être déjà été supprimé.')
        return
      }
      setError(cause.messageText || 'La suppression a échoué. Veuillez réessayer.')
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
      title="Supprimer cet employé ?"
      confirmLabel="Supprimer"
      pending={remove.isPending}
      onConfirm={() => void onConfirm()}
      description={
        <div className="space-y-3">
          <p>
            <strong className="text-ink">{name}</strong> sera retiré des listes et des
            sélections.
          </p>
          <Alert variant="danger" title="Suppression logique">
            Les pointages sont conservés et l’adresse e-mail reste réservée : elle ne pourra
            pas être réutilisée pour un autre employé.
          </Alert>
          {error ? <Alert variant="danger">{error}</Alert> : null}
        </div>
      }
    />
  )
}
