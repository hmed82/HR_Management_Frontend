import { useState } from 'react'
import { toast } from 'sonner'
import { Alert } from '@/components/ui/alert'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useDeleteDepartment } from '@/features/departments/hooks'
import { ApiError } from '@/lib/api/errors'
import type { Department } from '@/lib/api/types'

interface DeleteDepartmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  department: Department | null
}

export function DeleteDepartmentDialog({
  open,
  onOpenChange,
  department,
}: DeleteDepartmentDialogProps) {
  const remove = useDeleteDepartment()
  const [error, setError] = useState<string | null>(null)
  const count = department?.employeeCount ?? 0

  const onConfirm = async () => {
    if (!department) return
    setError(null)
    try {
      await remove.mutateAsync(department.id)
      toast.success(`Le service « ${department.name} » a été supprimé.`)
      onOpenChange(false)
    } catch (cause) {
      if (!(cause instanceof ApiError)) {
        setError('La suppression a échoué. Veuillez réessayer.')
        return
      }
      if (cause.status === 400) {
        setError(
          'Impossible de supprimer ce service : des employés y sont encore rattachés. Réaffectez-les avant de réessayer.',
        )
        return
      }
      if (cause.status === 404) {
        setError('Ce service n’existe plus. Il a peut-être déjà été supprimé.')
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
      title="Supprimer ce service ?"
      confirmLabel="Supprimer"
      pending={remove.isPending}
      confirmDisabled={count > 0}
      onConfirm={() => void onConfirm()}
      description={
        <div className="space-y-3">
          <p>
            Le service <strong className="text-ink">{department?.name}</strong> sera supprimé. Son
            nom restera réservé et ne pourra pas être réutilisé.
          </p>
          {count > 0 ? (
            <Alert variant="danger" title="Suppression impossible">
              {count} employé{count > 1 ? 's sont rattachés' : ' est rattaché'} à ce service.
              Réaffectez-{count > 1 ? 'les' : 'le'} avant de supprimer le service.
            </Alert>
          ) : null}
          {error ? <Alert variant="danger">{error}</Alert> : null}
        </div>
      }
    />
  )
}
