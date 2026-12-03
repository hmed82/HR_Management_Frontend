import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { ErrorBoundary } from '@/app/error-boundary'
import { AppRouter } from '@/app/router'
import { Providers } from '@/app/providers'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Root element not found')

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <Providers>
        <AppRouter />
        <Analytics />
        <SpeedInsights />
      </Providers>
    </ErrorBoundary>
  </StrictMode>,
)
