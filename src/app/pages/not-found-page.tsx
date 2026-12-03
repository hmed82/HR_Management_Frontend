import { useEffect } from 'react'
import { ButtonLink } from '@/components/ui/button-link'

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page introuvable — GRH'
  }, [])

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas px-6 text-center">
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="text-2xl font-semibold text-ink">Page introuvable</h1>
      <p className="max-w-md text-sm text-ink-secondary">
        La page que vous cherchez n’existe pas ou a été déplacée.
      </p>
      <ButtonLink to="/">Retour à l’accueil</ButtonLink>
    </main>
  )
}
