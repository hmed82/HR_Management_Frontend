import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

const VARIANTS = {
  danger: {
    box: 'border-danger/30 bg-danger-soft/50 text-danger',
    icon: AlertCircle,
  },
  success: {
    box: 'border-success/30 bg-success-soft/50 text-success',
    icon: CheckCircle2,
  },
  info: {
    box: 'border-primary/25 bg-primary-soft/60 text-primary',
    icon: Info,
  },
  warning: {
    box: 'border-warning/30 bg-warning-soft/60 text-warning',
    icon: AlertTriangle,
  },
} as const

interface AlertProps {
  variant?: keyof typeof VARIANTS
  title?: string
  children: ReactNode
  className?: string
}

export function Alert({ variant = 'danger', title, children, className }: AlertProps) {
  const config = VARIANTS[variant]
  const Icon = config.icon
  return (
    <div
      role={variant === 'danger' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-lg border px-4 py-3 text-sm', config.box, className)}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="text-ink">{children}</div>
      </div>
    </div>
  )
}
