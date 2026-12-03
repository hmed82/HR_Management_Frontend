import { zodResolver } from '@hookform/resolvers/zod'
import { Building2, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { useLogin } from '@/features/auth/hooks'
import { loginSchema, type LoginValues } from '@/features/auth/schemas'
import { ApiError } from '@/lib/api/errors'
import { useIsAuthenticated } from '@/lib/auth/session'

function safeRedirect(value: string | null): string {
  if (!value) return '/'
  if (!value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

export function LoginPage() {
  const authenticated = useIsAuthenticated()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const login = useLogin()
  const [showPassword, setShowPassword] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(0)

  const error = login.error instanceof ApiError ? login.error : null
  const retryAfter = error?.retryAfter ?? 0

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  useEffect(() => {
    document.title = 'Connexion — GRH'
  }, [])

  // Countdown for a 429. The state update happens inside the timer callback,
  // not synchronously in the effect body.
  useEffect(() => {
    if (retryAfter <= 0) return
    const deadline = Date.now() + retryAfter * 1000
    let timer = 0
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setSecondsLeft(remaining)
      if (remaining > 0) timer = window.setTimeout(tick, 500)
    }
    timer = window.setTimeout(tick, 0)
    return () => window.clearTimeout(timer)
  }, [retryAfter])

  if (authenticated) return <Navigate to={safeRedirect(searchParams.get('from'))} replace />

  const expired = Boolean((location.state as { expired?: boolean } | null)?.expired)
  const busy = isSubmitting || login.isPending || secondsLeft > 0

  const onSubmit = handleSubmit(async (values) => {
    try {
      await login.mutateAsync(values)
    } catch {
      // The error is rendered from the mutation state.
    }
  })

  return (
    <main className="grid min-h-screen bg-canvas lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-primary to-primary-active p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 text-sm font-bold">
            GR
          </span>
          <span className="text-lg font-semibold">GRH</span>
        </div>

        <div className="max-w-lg space-y-10">
          <div className="space-y-4">
            <h2 className="text-4xl leading-tight font-semibold tracking-tight">
              La gestion RH, sans friction.
            </h2>
            <p className="text-base text-white/80">
              Employés, services, pointages et imports Excel — un seul espace pour
              votre équipe administrative.
            </p>
          </div>

          <ul className="space-y-3 text-sm text-white/90">
            {[
              'Dossiers employés centralisés et à jour',
              'Suivi des pointages avec contrôle des anomalies',
              'Imports Excel et modèles de saisie en un clic',
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-white/80" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-6 text-xs text-white/70">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Accès authentifié
          </span>
          <span className="inline-flex items-center gap-2">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Usage interne
          </span>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
              GR
            </span>
            <div>
              <p className="text-base font-semibold text-ink">GRH</p>
              <p className="text-xs text-ink-secondary">Gestion des ressources humaines</p>
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">Connexion</h1>
            <p className="text-sm text-ink-secondary">
              Utilisez le compte fourni par votre administrateur.
            </p>
          </div>

          {expired ? (
            <Alert variant="info" className="mt-6">
              Votre session a expiré. Veuillez vous reconnecter.
            </Alert>
          ) : null}

          {error ? (
            <Alert variant="danger" className="mt-6">
              {error.status === 401
                ? 'Adresse e-mail ou mot de passe incorrect.'
                : error.isRateLimit
                  ? secondsLeft > 0
                    ? `Trop de tentatives. Réessayez dans ${secondsLeft} seconde${secondsLeft > 1 ? 's' : ''}.`
                    : 'Trop de tentatives. Veuillez patienter une minute.'
                  : error.messageText}
            </Alert>
          ) : null}

          <form className="mt-6 space-y-5" onSubmit={onSubmit} noValidate>
            <Field id="email" label="Adresse e-mail" error={errors.email?.message} required>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                autoFocus
                placeholder="prenom.nom@entreprise.dz"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                {...register('email')}
              />
            </Field>

            <Field id="password" label="Mot de passe" error={errors.password?.message} required>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pr-11"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-ink-secondary hover:text-ink"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </Field>

            <Button type="submit" className="w-full" size="lg" disabled={busy}>
              {isSubmitting || login.isPending ? <Spinner className="text-white" /> : null}
              {secondsLeft > 0 ? `Réessayez dans ${secondsLeft} s` : 'Se connecter'}
            </Button>
          </form>

          <p className="mt-8 text-center text-xs text-ink-secondary">
            Accès réservé au personnel autorisé. Les comptes sont créés par un administrateur.
          </p>
        </div>
      </section>
    </main>
  )
}
