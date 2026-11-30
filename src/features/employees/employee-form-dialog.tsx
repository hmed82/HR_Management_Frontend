import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { useDepartmentOptions } from '@/features/departments/hooks'
import {
  useCreateEmployee,
  useUpdateEmployee,
} from '@/features/employees/hooks'
import { employeeSchema, type EmployeeValues } from '@/features/employees/schemas'
import { ApiError } from '@/lib/api/errors'
import type { Employee } from '@/lib/api/types'

interface EmployeeFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** `null`/`undefined` creates a new employee. */
  employee?: Employee | null
}

export function EmployeeFormDialog({ open, onOpenChange, employee }: EmployeeFormDialogProps) {
  const departments = useDepartmentOptions()
  const create = useCreateEmployee()
  const update = useUpdateEmployee()
  const editing = Boolean(employee)
  const noDepartments = !departments.isPending && (departments.data?.length ?? 0) === 0

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      hireDate: '',
      departmentId: '',
      isActive: true,
    },
  })

  useEffect(() => {
    if (!open) return
    reset({
      firstName: employee?.firstName ?? '',
      lastName: employee?.lastName ?? '',
      email: employee?.email ?? '',
      phone: employee?.phone ?? '',
      hireDate: employee?.hireDate ?? '',
      departmentId: employee?.departmentId ? String(employee.departmentId) : '',
      isActive: employee?.isActive ?? true,
    })
  }, [open, employee, reset])

  const pending = isSubmitting || create.isPending || update.isPending

  const onSubmit = handleSubmit(async (values) => {
    clearErrors()
    const payload = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim() || null,
      phone: values.phone.trim() || null,
      hireDate: values.hireDate.trim() || null,
      departmentId: Number(values.departmentId),
      isActive: values.isActive,
    }

    try {
      if (employee) {
        await update.mutateAsync({ id: employee.id, input: payload })
        toast.success('Employé mis à jour.')
      } else {
        await create.mutateAsync({
          ...payload,
          email: payload.email ?? undefined,
          phone: payload.phone ?? undefined,
          hireDate: payload.hireDate ?? undefined,
        })
        toast.success('Employé créé.')
      }
      onOpenChange(false)
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setError('root', { message: 'La sauvegarde a échoué. Veuillez réessayer.' })
        return
      }
      if (error.status === 409) {
        setError('email', {
          message: 'Cette adresse e-mail est déjà utilisée par un employé.',
        })
        return
      }
      if (error.status === 404) {
        if (/department/i.test(error.messageText)) {
          setError('departmentId', {
            message: 'Ce service n’existe plus. Sélectionnez un autre service.',
          })
        } else {
          setError('root', {
            message: 'Cet employé n’existe plus. Fermez cette fenêtre et actualisez la liste.',
          })
        }
        return
      }
      if (error.status === 400) {
        setError('root', { message: error.messageText })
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
        title={editing ? 'Modifier l’employé' : 'Nouvel employé'}
        description={
          editing
            ? 'Les pointages existants sont conservés.'
            : 'Renseignez l’identité et le service de l’employé.'
        }
        className="max-w-2xl"
        footer={
          <>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Annuler
            </Button>
            <Button
              type="submit"
              form="employee-form"
              disabled={pending || noDepartments || departments.isError}
            >
              {pending ? <Spinner className="text-white" /> : null}
              {editing ? 'Enregistrer' : 'Créer l’employé'}
            </Button>
          </>
        }
        onPointerDownOutside={(event) => {
          if (pending) event.preventDefault()
        }}
      >
        <form id="employee-form" className="space-y-4" onSubmit={onSubmit} noValidate>
          {errors.root?.message ? <Alert variant="danger">{errors.root.message}</Alert> : null}

          {noDepartments ? (
            <Alert variant="info" title="Aucun service disponible">
              Créez d’abord un service, puis revenez pour rattacher l’employé.{' '}
              <Link
                to="/services"
                onClick={() => onOpenChange(false)}
                className="font-medium underline underline-offset-2"
              >
                Gérer les services
              </Link>
            </Alert>
          ) : null}

          {departments.isError ? (
            <Alert variant="danger" title="Services indisponibles">
              Impossible de charger la liste des services. Vérifiez votre connexion puis{' '}
              <button
                type="button"
                onClick={() => void departments.refetch()}
                className="font-medium underline underline-offset-2"
              >
                réessayez
              </button>
              .
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="firstName" label="Prénom" error={errors.firstName?.message} required>
              <Input
                id="firstName"
                autoComplete="given-name"
                placeholder="Amine"
                aria-invalid={Boolean(errors.firstName)}
                aria-describedby={errors.firstName ? 'firstName-error' : undefined}
                {...register('firstName')}
              />
            </Field>

            <Field id="lastName" label="Nom" error={errors.lastName?.message} required>
              <Input
                id="lastName"
                autoComplete="family-name"
                placeholder="Benali"
                aria-invalid={Boolean(errors.lastName)}
                aria-describedby={errors.lastName ? 'lastName-error' : undefined}
                {...register('lastName')}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="employee-email" label="Adresse e-mail" error={errors.email?.message}>
              <Input
                id="employee-email"
                type="email"
                autoComplete="email"
                placeholder="prenom.nom@entreprise.dz"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'employee-email-error' : undefined}
                {...register('email')}
              />
            </Field>

            <Field
              id="phone"
              label="Téléphone"
              error={errors.phone?.message}
              hint="Format algérien : 0550000000."
            >
              <Input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="0550000000"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'phone-error' : 'phone-hint'}
                {...register('phone')}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="departmentId"
              label="Service"
              error={errors.departmentId?.message}
              required
            >
              <Controller
                control={control}
                name="departmentId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="departmentId"
                      aria-invalid={Boolean(errors.departmentId)}
                      aria-describedby={
                        errors.departmentId ? 'departmentId-error' : undefined
                      }
                      disabled={departments.isPending}
                    >
                      <SelectValue placeholder="Sélectionner un service" />
                    </SelectTrigger>
                    <SelectContent>
                      {(departments.data ?? []).map((department) => (
                        <SelectItem key={department.id} value={String(department.id)}>
                          {department.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>

            <Field
              id="hireDate"
              label="Date d’embauche"
              error={errors.hireDate?.message}
              hint="Facultatif."
            >
              <Input
                id="hireDate"
                type="date"
                aria-invalid={Boolean(errors.hireDate)}
                aria-describedby={errors.hireDate ? 'hireDate-error' : 'hireDate-hint'}
                {...register('hireDate')}
              />
            </Field>
          </div>

          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/40 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">Employé actif</p>
                  <p className="text-xs text-ink-secondary">
                    Un employé inactif reste consultable mais n’apparaît pas dans les listes
                    filtrées sur l’activité.
                  </p>
                </div>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  aria-label="Employé actif"
                />
              </div>
            )}
          />
        </form>
      </DialogContent>
    </Dialog>
  )
}
