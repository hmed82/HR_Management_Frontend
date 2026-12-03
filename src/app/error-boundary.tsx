import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

/**
 * Last-resort boundary for render failures. Query and mutation errors are
 * handled in place; this catches programming errors so the user gets a way out
 * instead of a blank page.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error', error, info.componentStack)
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children

    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas px-6 text-center">
        <p className="text-sm font-semibold text-danger">Erreur inattendue</p>
        <h1 className="text-2xl font-semibold text-ink">Quelque chose s’est mal passé</h1>
        <p className="max-w-md text-sm text-ink-secondary">
          L’application a rencontré un problème inattendu. Rechargez la page pour reprendre ;
          vos données enregistrées ne sont pas affectées.
        </p>
        <Button onClick={() => window.location.reload()}>Recharger la page</Button>
      </main>
    )
  }
}
