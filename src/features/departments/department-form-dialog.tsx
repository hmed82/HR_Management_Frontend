import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { useCreateDepartment, useUpdateDepartment } from '@/features/departments/hooks'
import { departmentSchema, type DepartmentValues } from '@/features/departments/schemas'
import { ApiError } from '@/lib/api/errors'
import type { Department } from '@/lib/api/types'

interface DepartmentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** `null`/`undefined` creates a new department. */
  department?: Department | null
}

export function DepartmentFormDialog({
  open,
  onOpenChange,
  department,
}: DepartmentFormDialogProps) {
  const create = useCreateDepartment()
  const update = useUpdateDepartment()
  const [formError, setFormError] = useState<string | null>(null)
  const editing = Boolean(department)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<DepartmentValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: { name: '', description: '' },
  })

  useEffect(() => {
    if (!open) return
    setFormError(null)
    reset({
      name: department?.name ?? '',
      description: department?.description ?? '',
    })
  }, [open, department, reset])

  const description = watch('description')
  const pending = isSubmitting || create.isPending || update.isPending

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    const name = values.name.trim()
    const description = values.description.trim()

    try {
      if (department) {
        await update.mutateAsync({
          id: department.id,
          input: { name, description: description || null },
        })
        toast.success('Service mis à jour.')
      } else {
        await create.mutateAsync({ name, description: description || undefined })
        toast.success('Service créé.')
      }
      onOpenChange(false)
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setFormError('La sauvegarde a échoué. Veuillez réessayer.')
        return
      }
      if (error.status === 409) {
        setError('name', {
          message: 'Un service porte déjà ce nom. Choisissez un autre nom.',
        })
        return
      }
      if (error.status === 404) {
        setFormError('Ce service n’existe plus. Fermez cette fenêtre et actualisez la liste.')
        return
      }
      if (error.status === 400) {
        setFormError(error.messageText)
        return
      }
      setFormError(error.messageText || 'La sauvegarde a échoué. Veuillez réessayer.')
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
        title={editing ? 'Modifier le service' : 'Nouveau service'}
        description={
          editing
            ? 'Les employés rattachés conservent leur service.'
            : 'Un service regroupe les employés d’une même équipe.'
        }
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Annuler
            </Button>
            <Button type="submit" form="department-form" disabled={pending}>
              {pending ? <Spinner className="text-white" /> : null}
              {editing ? 'Enregistrer' : 'Créer le service'}
            </Button>
          </>
        }
        onPointerDownOutside={(event) => {
          if (pending) event.preventDefault()
        }}
      >
        <form id="department-form" className="space-y-4" onSubmit={onSubmit} noValidate>
          {formError ? <Alert variant="danger">{formError}</Alert> : null}

          <Field
            id="department-name"
            label="Nom du service"
            error={errors.name?.message}
            hint="Entre 2 et 100 caractères. Le nom doit être unique."
            required
          >
            <Input
              id="department-name"
              placeholder="Ex. Ressources humaines"
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'department-name-error' : 'department-name-hint'}
              {...register('name')}
            />
          </Field>

          <Field
            id="department-description"
            label="Description"
            error={errors.description?.message}
            hint={`${description.trim().length}/500 caractères. Facultatif.`}
          >
            <Textarea
              id="department-description"
              placeholder="Missions et périmètre du service…"
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? 'department-description-error' : 'department-description-hint'
              }
              {...register('description')}
            />
          </Field>
        </form>
      </DialogContent>
    </Dialog>
  )
}
