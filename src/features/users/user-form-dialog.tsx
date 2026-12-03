import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { useCreateUser, useUpdateUser } from '@/features/users/hooks'
import { userFormSchema, type UserFormValues } from '@/features/users/schemas'
import { ApiError } from '@/lib/api/errors'
import type { User, UserRole } from '@/lib/api/types'

interface UserFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** `null`/`undefined` creates a new account. */
  user?: User | null
}

export function UserFormDialog({ open, onOpenChange, user }: UserFormDialogProps) {
  const create = useCreateUser()
  const update = useUpdateUser()
  const editing = Boolean(user)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema(editing)),
    defaultValues: {
      email: '',
      password: '',
      name: '',
      role: 'user',
      isActive: true,
    },
  })

  useEffect(() => {
    if (!open) return
    reset({
      email: user?.email ?? '',
      password: '',
      name: user?.name ?? '',
      role: user?.role ?? 'user',
      isActive: user?.isActive ?? true,
    })
  }, [open, user, reset])

  const pending = isSubmitting || create.isPending || update.isPending

  const onSubmit = handleSubmit(async (values) => {
    clearErrors()
    const name = values.name.trim()
    const password = values.password.trim()

    try {
      if (user) {
        await update.mutateAsync({
          id: user.id,
          input: {
            ...(password ? { password } : {}),
            // The API cannot clear a name; an empty field keeps the current one.
            ...(name ? { name } : {}),
            role: values.role,
            isActive: values.isActive,
          },
        })
        toast.success('Utilisateur mis à jour.')
      } else {
        await create.mutateAsync({
          email: values.email.trim(),
          password,
          ...(name ? { name } : {}),
          role: values.role,
          isActive: values.isActive,
        })
        toast.success('Utilisateur créé.')
      }
      onOpenChange(false)
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setError('root', { message: 'La sauvegarde a échoué. Veuillez réessayer.' })
        return
      }
      if (error.status === 409) {
        setError('email', { message: 'Cette adresse e-mail est déjà utilisée.' })
        return
      }
      if (error.status === 404) {
        setError('root', {
          message: 'Cet utilisateur n’existe plus. Fermez cette fenêtre et actualisez la liste.',
        })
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
        title={editing ? 'Modifier l’utilisateur' : 'Nouvel utilisateur'}
        description={
          editing
            ? 'L’adresse e-mail ne peut pas être modifiée.'
            : 'Le compte pourra se connecter avec ces identifiants.'
        }
        footer={
          <>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Annuler
            </Button>
            <Button type="submit" form="user-form" disabled={pending}>
              {pending ? <Spinner className="text-white" /> : null}
              {editing ? 'Enregistrer' : 'Créer l’utilisateur'}
            </Button>
          </>
        }
        onPointerDownOutside={(event) => {
          if (pending) event.preventDefault()
        }}
      >
        <form id="user-form" className="space-y-4" onSubmit={onSubmit} noValidate>
          {errors.root?.message ? <Alert variant="danger">{errors.root.message}</Alert> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="name"
              label="Nom complet"
              error={errors.name?.message}
              hint={editing ? 'Laisser vide pour conserver le nom actuel.' : 'Facultatif.'}
            >
              <Input
                id="name"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'name-error' : 'name-hint'}
                {...register('name')}
              />
            </Field>

            <Field
              id="user-email"
              label="Adresse e-mail"
              error={errors.email?.message}
              required={!editing}
              hint={editing ? 'Non modifiable après création.' : undefined}
            >
              <Input
                id="user-email"
                type="email"
                autoComplete="email"
                disabled={editing}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email ? 'user-email-error' : editing ? 'user-email-hint' : undefined
                }
                {...register('email')}
              />
            </Field>
          </div>

          <Field
            id="password"
            label="Mot de passe"
            error={errors.password?.message}
            required={!editing}
            hint={
              editing
                ? 'Laisser vide pour conserver le mot de passe actuel.'
                : '6 caractères minimum, dont une minuscule et un chiffre.'
            }
          >
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : 'password-hint'}
              {...register('password')}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="role" label="Rôle" error={errors.role?.message} required>
              <Controller
                control={control}
                name="role"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => field.onChange(value as UserRole)}
                  >
                    <SelectTrigger
                      id="role"
                      aria-label="Rôle"
                      aria-invalid={Boolean(errors.role)}
                      aria-describedby={errors.role ? 'role-error' : undefined}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">Utilisateur</SelectItem>
                      <SelectItem value="admin">Administrateur</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>

            <div className="space-y-1.5">
              <Label htmlFor="isActive">Compte actif</Label>
              <Controller
                control={control}
                name="isActive"
                render={({ field }) => (
                  <div className="flex h-10 items-center gap-3">
                    <Switch
                      id="isActive"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                    <span className="text-sm text-ink-secondary">
                      {field.value ? 'Actif' : 'Inactif'}
                    </span>
                  </div>
                )}
              />
              <p className="text-xs text-ink-secondary">
                Un compte inactif ne peut plus se connecter.
              </p>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
