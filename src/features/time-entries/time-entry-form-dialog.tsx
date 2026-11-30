import { zodResolver } from '@hookform/resolvers/zod'
import { Clock3 } from 'lucide-react'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { StatusBadge } from '@/components/ui/badge'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EmployeeCombobox } from '@/features/employees/employee-combobox'
import { useCreateTimeEntry, useUpdateTimeEntry } from '@/features/time-entries/hooks'
import { timeEntrySchema, type TimeEntryValues } from '@/features/time-entries/schemas'
import { ApiError } from '@/lib/api/errors'
import type { TimeEntry } from '@/lib/api/types'
import {
  durationMinutes,
  formatDate,
  formatDuration,
  fullName,
  previewStatus,
  todayISO,
  toWireTime,
} from '@/lib/format'

interface TimeEntryFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** `null`/`undefined` creates a new entry. */
  entry?: TimeEntry | null
  defaultEmployeeId?: number | null
  defaultDate?: string
}

export function TimeEntryFormDialog({
  open,
  onOpenChange,
  entry,
  defaultEmployeeId,
  defaultDate,
}: TimeEntryFormDialogProps) {
  const create = useCreateTimeEntry()
  const update = useUpdateTimeEntry()
  const editing = Boolean(entry)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TimeEntryValues>({
    resolver: zodResolver(timeEntrySchema),
    defaultValues: {
      employeeId: 0,
      date: todayISO(),
      clockIn: '',
      clockOut: '',
    },
  })

  useEffect(() => {
    if (!open) return
    reset({
      // A deleted employee cannot be reused; force a fresh choice.
      employeeId: entry?.employee ? entry.employeeId : (defaultEmployeeId ?? 0),
      date: entry?.date ?? defaultDate ?? todayISO(),
      clockIn: entry?.clockIn.slice(0, 5) ?? '',
      clockOut: entry?.clockOut?.slice(0, 5) ?? '',
    })
  }, [open, entry, defaultEmployeeId, defaultDate, reset])

  const clockIn = watch('clockIn')
  const clockOut = watch('clockOut')
  const status = previewStatus(clockIn, clockOut)
  const minutes = durationMinutes(clockIn, clockOut)
  const pending = isSubmitting || create.isPending || update.isPending

  const onSubmit = handleSubmit(async (values) => {
    clearErrors()
    const clockInWire = toWireTime(values.clockIn)
    const clockOutWire = values.clockOut.trim() ? toWireTime(values.clockOut) : null

    try {
      if (entry) {
        await update.mutateAsync({
          id: entry.id,
          input: {
            employeeId: values.employeeId,
            date: values.date,
            clockIn: clockInWire,
            clockOut: clockOutWire,
          },
        })
        toast.success('Pointage mis à jour.')
      } else {
        await create.mutateAsync({
          employeeId: values.employeeId,
          date: values.date,
          clockIn: clockInWire,
          ...(clockOutWire ? { clockOut: clockOutWire } : {}),
        })
        toast.success('Pointage créé.')
      }
      onOpenChange(false)
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setError('root', { message: 'La sauvegarde a échoué. Veuillez réessayer.' })
        return
      }
      if (error.status === 409) {
        setError('date', {
          message: 'Un pointage existe déjà pour cet employé à cette date.',
        })
        return
      }
      if (error.status === 404) {
        if (/employee/i.test(error.messageText)) {
          setError('employeeId', {
            message: 'Cet employé n’existe plus. Sélectionnez un autre employé.',
          })
        } else {
          setError('root', {
            message: 'Ce pointage n’existe plus. Fermez cette fenêtre et actualisez la liste.',
          })
        }
        return
      }
      setError('root', {
        message: error.messageText || 'La sauvegarde a échoué. Veuillez réessayer.',
      })
    }
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next)
      }}
    >
      <DialogContent
        title={editing ? 'Modifier le pointage' : 'Nouveau pointage'}
        description={
          editing
            ? 'Le statut est recalculé automatiquement par le serveur.'
            : 'Un seul pointage par employé et par jour.'
        }
        className="max-w-2xl"
        footer={
          <>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Annuler
            </Button>
            <Button type="submit" form="time-entry-form" disabled={pending}>
              {pending ? <Spinner className="text-white" /> : null}
              {editing ? 'Enregistrer' : 'Créer le pointage'}
            </Button>
          </>
        }
        onPointerDownOutside={(event) => {
          if (pending) event.preventDefault()
        }}
      >
        <form id="time-entry-form" className="space-y-4" onSubmit={onSubmit} noValidate>
          {errors.root?.message ? <Alert variant="danger">{errors.root.message}</Alert> : null}

          <Field
            id="employeeId"
            label="Employé"
            error={errors.employeeId?.message}
            required
          >
            <Controller
              control={control}
              name="employeeId"
              render={({ field }) => (
                <EmployeeCombobox
                  id="employeeId"
                  label="Employé"
                  value={field.value > 0 ? field.value : null}
                  onChange={(next) => field.onChange(next ?? 0)}
                  selectedLabel={
                    entry?.employee && entry.employeeId === field.value
                      ? fullName(entry.employee)
                      : undefined
                  }
                  invalid={Boolean(errors.employeeId)}
                  describedBy={errors.employeeId ? 'employeeId-error' : undefined}
                />
              )}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="entry-date" label="Date" error={errors.date?.message} required>
              <Input
                id="entry-date"
                type="date"
                aria-invalid={Boolean(errors.date)}
                aria-describedby={errors.date ? 'entry-date-error' : undefined}
                {...register('date')}
              />
            </Field>

            <Field
              id="clockIn"
              label="Arrivée"
              error={errors.clockIn?.message}
              required
            >
              <Input
                id="clockIn"
                type="time"
                step={1}
                aria-invalid={Boolean(errors.clockIn)}
                aria-describedby={errors.clockIn ? 'clockIn-error' : undefined}
                {...register('clockIn')}
              />
            </Field>

            <Field
              id="clockOut"
              label="Départ"
              error={errors.clockOut?.message}
              hint="Facultatif."
            >
              <Input
                id="clockOut"
                type="time"
                step={1}
                aria-invalid={Boolean(errors.clockOut)}
                aria-describedby={errors.clockOut ? 'clockOut-error' : 'clockOut-hint'}
                {...register('clockOut')}
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3">
            <Clock3 className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium text-ink">
                {formatDate(watch('date'))} · durée {formatDuration(minutes)}
              </p>
              <p className="text-xs text-ink-secondary">
                {status === 'INVALID'
                  ? 'L’heure de départ doit être postérieure à l’heure d’arrivée.'
                  : status === 'INCOMPLETE'
                    ? 'Renseignez le départ pour compléter le pointage.'
                    : 'Pointage complet.'}
              </p>
            </div>
            <StatusBadge status={status} />
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
