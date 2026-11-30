import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Avatar } from '@/components/ui/avatar'
import { ActiveBadge, RoleBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/ui/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { ErrorState } from '@/components/ui/states'
import { useProfile, useUpdateProfile } from '@/features/auth/hooks'
import {
  passwordSchema,
  profileSchema,
  type PasswordValues,
  type ProfileValues,
} from '@/features/auth/schemas'
import { ApiError } from '@/lib/api/errors'
import { formatDate } from '@/lib/format'

function fieldMessage(error: unknown, field: string): string | undefined {
  if (!(error instanceof ApiError)) return undefined
  return error.messages.find((message) => message.toLowerCase().startsWith(field.toLowerCase()))
}

export function ProfilePage() {
  const profile = useProfile()
  const updateName = useUpdateProfile()
  const updatePassword = useUpdateProfile()

  const nameForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '' },
  })

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '', confirm: '' },
  })

  const { reset: resetName } = nameForm
  const { reset: resetPassword } = passwordForm

  useEffect(() => {
    if (profile.data) resetName({ name: profile.data.name ?? '' })
  }, [profile.data, resetName])

  const onSubmitName = nameForm.handleSubmit(async (values) => {
    try {
      await updateName.mutateAsync({ name: values.name.trim() || undefined })
      toast.success('Profil mis à jour.')
    } catch (error) {
      const message = fieldMessage(error, 'name')
      if (message) {
        nameForm.setError('name', { message })
        return
      }
      toast.error(error instanceof ApiError ? error.messageText : 'La mise à jour a échoué.')
    }
  })

  const onSubmitPassword = passwordForm.handleSubmit(async (values) => {
    try {
      await updatePassword.mutateAsync({ password: values.password })
      resetPassword({ password: '', confirm: '' })
      toast.success('Mot de passe mis à jour.')
    } catch (error) {
      const message = fieldMessage(error, 'password')
      if (message) {
        passwordForm.setError('password', { message })
        return
      }
      toast.error(error instanceof ApiError ? error.messageText : 'La mise à jour a échoué.')
    }
  })

  if (profile.isPending) {
    return (
      <div className="space-y-6">
        <PageHeader title="Mon profil" description="Vos informations de connexion." />
        <Card>
          <CardContent className="space-y-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-64" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (profile.isError || !profile.data) {
    return (
      <div className="space-y-6">
        <PageHeader title="Mon profil" />
        <ErrorState onRetry={() => void profile.refetch()} />
      </div>
    )
  }

  const user = profile.data
  const displayName = user.name ?? 'Nom non renseigné'

  return (
    <div className="space-y-6">
      <PageHeader title="Mon profil" description="Vos informations de connexion." />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-4">
          <Avatar name={user.name ?? user.email} size="xl" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold text-ink">{displayName}</p>
            <p className="truncate text-sm text-ink-secondary">{user.email}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <RoleBadge role={user.role} />
              <ActiveBadge active={user.isActive} />
            </div>
          </div>
          <p className="text-xs text-ink-secondary">Membre depuis le {formatDate(user.createdAt)}</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
              Informations personnelles
            </CardTitle>
            <CardDescription>Votre nom apparaît dans l’application.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={onSubmitName} noValidate>
              <Field
                id="name"
                label="Nom complet"
                hint="Laissez vide pour conserver le nom actuel."
                error={nameForm.formState.errors.name?.message}
              >
                <Input
                  id="name"
                  autoComplete="name"
                  placeholder="Prénom Nom"
                  aria-invalid={Boolean(nameForm.formState.errors.name)}
                  aria-describedby={
                    nameForm.formState.errors.name ? 'name-error' : 'name-hint'
                  }
                  {...nameForm.register('name')}
                />
              </Field>

              <Field id="email-readonly" label="Adresse e-mail">
                <Input id="email-readonly" value={user.email} readOnly disabled />
              </Field>

              <div className="flex justify-end">
                <Button type="submit" disabled={updateName.isPending}>
                  {updateName.isPending ? <Spinner className="text-white" /> : null}
                  Enregistrer
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
              Mot de passe
            </CardTitle>
            <CardDescription>
              Au moins 6 caractères, une minuscule et un chiffre.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={onSubmitPassword} noValidate>
              <Field
                id="new-password"
                label="Nouveau mot de passe"
                error={passwordForm.formState.errors.password?.message}
                required
              >
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  aria-invalid={Boolean(passwordForm.formState.errors.password)}
                  aria-describedby={
                    passwordForm.formState.errors.password ? 'new-password-error' : undefined
                  }
                  {...passwordForm.register('password')}
                />
              </Field>

              <Field
                id="confirm-password"
                label="Confirmer le mot de passe"
                error={passwordForm.formState.errors.confirm?.message}
                required
              >
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  aria-invalid={Boolean(passwordForm.formState.errors.confirm)}
                  aria-describedby={
                    passwordForm.formState.errors.confirm ? 'confirm-password-error' : undefined
                  }
                  {...passwordForm.register('confirm')}
                />
              </Field>

              <div className="flex items-center justify-between gap-3">
                <p className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Session valable 1 heure, sans renouvellement automatique.
                </p>
                <Button type="submit" variant="outline" disabled={updatePassword.isPending}>
                  {updatePassword.isPending ? <Spinner /> : null}
                  Mettre à jour
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
