import { useState } from 'react'
import { toast } from 'sonner'
import { Alert } from '@/components/ui/alert'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useDeleteUser } from '@/features/users/hooks'
import { ApiError } from '@/lib/api/errors'
import type { User } from '@/lib/api/types'

interface DeleteUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: User | null
  /** The signed-in account cannot be deleted (the API has no guard). */
  selfId?: number
}

export function DeleteUserDialog({ open, onOpenChange, user, selfId }: DeleteUserDialogProps) {
  const remove = useDeleteUser()
  const [error, setError] = useState<string | null>(null)
  const isSelf = user !== null && user.id === selfId

  const onConfirm = async () => {
    if (!user || isSelf) return
    setError(null)
    try {
      await remove.mutateAsync(user.id)
      toast.success('Utilisateur supprimé.')
      onOpenChange(false)
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        setError('Cet utilisateur n’existe plus. Il a peut-être déjà été supprimé.')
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
      title={isSelf ? 'Suppression impossible' : 'Supprimer cet utilisateur ?'}
      confirmLabel="Supprimer"
      confirmDisabled={isSelf}
      pending={remove.isPending}
      onConfirm={() => void onConfirm()}
      description={
        <div className="space-y-3">
          {user ? (
            <p>
              <strong className="text-ink">{user.name ?? user.email}</strong>
              {user.name ? ` (${user.email})` : null} ne pourra plus se connecter. Le compte est
              désactivé et l’adresse e-mail reste réservée.
            </p>
          ) : null}
          {isSelf ? (
            <Alert variant="warning" title="Vous ne pouvez pas supprimer votre propre compte.">
              Demandez à un autre administrateur de le faire si nécessaire.
            </Alert>
          ) : null}
          {error ? <Alert variant="danger">{error}</Alert> : null}
        </div>
      }
    />
  )
}
