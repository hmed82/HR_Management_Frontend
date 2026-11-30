import { Link } from 'react-router-dom'
import { buttonStyles } from '@/components/ui/button-styles'
import type { ButtonProps } from '@/components/ui/button'
import { cn } from '@/lib/cn'

type ButtonLinkProps = Omit<React.ComponentProps<typeof Link>, 'className'> & {
  className?: string
  variant?: ButtonProps['variant']
  size?: ButtonProps['size']
}

/** A router link that looks like a button. */
export function ButtonLink({ className, variant, size, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonStyles({ variant, size }), className)} {...props} />
}
