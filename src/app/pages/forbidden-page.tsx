import { ButtonLink } from '@/components/ui/button-link'

export function ForbiddenPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-sm font-semibold text-primary">403</p>
      <h1 className="text-2xl font-semibold text-ink">Accès refusé</h1>
      <p className="max-w-md text-sm text-ink-secondary">
        Votre compte ne dispose pas des droits nécessaires pour consulter cette page.
      </p>
      <ButtonLink to="/">Retour au tableau de bord</ButtonLink>
    </div>
  )
}
