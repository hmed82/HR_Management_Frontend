import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const badgeStyles = cva(
  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral: 'bg-muted text-ink-secondary',
        success: 'bg-success-soft text-success',
        warning: 'bg-warning-soft text-warning',
        danger: 'bg-danger-soft text-danger',
        primary: 'bg-primary-soft text-primary',
        outline: 'border border-border-strong text-ink-secondary',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
)

export type BadgeProps = ComponentProps<'span'> & VariantProps<typeof badgeStyles>

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeStyles({ variant }), className)} {...props} />
}

export function StatusBadge({ status }: { status: 'COMPLETE' | 'INCOMPLETE' | 'INVALID' }) {
  const labels = {
    COMPLETE: 'Complet',
    INCOMPLETE: 'Incomplet',
    INVALID: 'Invalide',
  } as const
  const variants = {
    COMPLETE: 'success',
    INCOMPLETE: 'warning',
    INVALID: 'danger',
  } as const
  return <Badge variant={variants[status]}>{labels[status]}</Badge>
}

export function ActiveBadge({ active }: { active: boolean }) {
  return <Badge variant={active ? 'success' : 'neutral'}>{active ? 'Actif' : 'Inactif'}</Badge>
}

export function RoleBadge({ role }: { role: 'admin' | 'user' }) {
  return (
    <Badge variant={role === 'admin' ? 'primary' : 'neutral'}>
      {role === 'admin' ? 'Administrateur' : 'Utilisateur'}
    </Badge>
  )
}
