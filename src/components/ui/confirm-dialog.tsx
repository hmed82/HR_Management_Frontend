import * as AlertDialog from '@radix-ui/react-alert-dialog'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { buttonStyles } from './button-styles'
import { Spinner } from './spinner'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  pending?: boolean
  /** Disable the confirm action (e.g. a deletion the API would refuse). */
  confirmDisabled?: boolean
  onConfirm: () => void
}

/** Destructive confirmation built on Radix AlertDialog (focus is trapped). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  destructive = true,
  pending = false,
  confirmDisabled = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[1px]" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-card border border-border bg-surface p-5 shadow-pop">
          <AlertDialog.Title className="text-base font-semibold text-ink">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description asChild>
            <div className="mt-2 text-sm text-ink-secondary">{description}</div>
          </AlertDialog.Description>

          <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
            <AlertDialog.Cancel
              className={cn(buttonStyles({ variant: 'outline' }))}
              disabled={pending}
            >
              {cancelLabel}
            </AlertDialog.Cancel>
            <AlertDialog.Action
              className={cn(
                buttonStyles({ variant: destructive ? 'danger' : 'primary' }),
                'disabled:pointer-events-none disabled:opacity-50',
              )}
              onClick={(event) => {
                // The parent closes after the mutation resolves.
                event.preventDefault()
                onConfirm()
              }}
              disabled={pending || confirmDisabled}
            >
              {pending ? <Spinner className="text-white" /> : null}
              {confirmLabel}
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
