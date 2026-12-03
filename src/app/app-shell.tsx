import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import * as Dialog from '@radix-ui/react-dialog'
import {
  Building2,
  ChevronDown,
  Clock3,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCircle,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import { Suspense, useEffect, useRef, useState, type ComponentType } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Avatar } from '@/components/ui/avatar'
import { RoleBadge } from '@/components/ui/badge'
import { PageFallback } from '@/components/ui/page-fallback'
import { cn } from '@/lib/cn'
import { useCurrentUser } from '@/lib/auth/session'
import { useLogout } from '@/features/auth/hooks'

interface NavItem {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
  end?: boolean
  /** Hidden for the read-only `user` role. */
  adminOnly?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/employes', label: 'Employés', icon: Users },
  { to: '/services', label: 'Services', icon: Building2 },
  { to: '/pointages', label: 'Pointages', icon: Clock3 },
  { to: '/utilisateurs', label: 'Utilisateurs', icon: UserCog, adminOnly: true },
  { to: '/profil', label: 'Mon profil', icon: UserCircle },
]

function navItemClasses(isActive: boolean): string {
  return cn(
    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-primary-soft text-primary'
      : 'text-ink-secondary hover:bg-muted hover:text-ink',
  )
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
        GR
      </span>
      <div className="leading-tight">
        <p className="text-sm font-semibold text-ink">GRH</p>
        <p className="text-xs text-ink-secondary">Gestion RH</p>
      </div>
    </div>
  )
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const user = useCurrentUser()
  return (
    <nav aria-label="Navigation principale" className="space-y-1">
      {NAV_ITEMS.filter((item) => !item.adminOnly || user?.role === 'admin').map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) => navItemClasses(isActive)}
        >
          <item.icon className="h-4 w-4" aria-hidden="true" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

function UserMenu() {
  const user = useCurrentUser()
  const logout = useLogout()
  if (!user) return null

  return (
    <DropdownMenu.Root>
      <div className="relative">
        {/* The avatar sits outside the trigger so it never counts as visible
            text of the control (axe label-content-name-mismatch). */}
        <Avatar
          name={user.email}
          size="sm"
          className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2"
        />
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="flex items-center gap-2 rounded-lg py-1.5 pr-2 pl-12 text-left transition-colors hover:bg-muted"
            aria-label={`${user.email} ${
              user.role === 'admin' ? 'Administrateur' : 'Utilisateur'
            } — menu du compte`}
          >
            <span className="hidden min-w-0 sm:block">
              <span className="block truncate text-sm font-medium text-ink">{user.email}</span>{' '}
              <span className="block text-xs text-ink-secondary">
                {user.role === 'admin' ? 'Administrateur' : 'Utilisateur'}
              </span>
            </span>
            <ChevronDown className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
          </button>
        </DropdownMenu.Trigger>
      </div>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-56 rounded-lg border border-border bg-surface p-1 shadow-pop"
        >
          <div className="px-2 py-2">
            <p className="truncate text-sm font-medium text-ink">{user.email}</p>
            <div className="mt-1">
              <RoleBadge role={user.role} />
            </div>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item asChild>
            <NavLink
              to="/profil"
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-ink outline-none data-[highlighted]:bg-muted"
            >
              <UserCircle className="h-4 w-4" aria-hidden="true" />
              Mon profil
            </NavLink>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={() => logout()}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-danger outline-none data-[highlighted]:bg-danger-soft"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Se déconnecter
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Brand />
      <div className="flex-1">
        <NavList onNavigate={onNavigate} />
      </div>
      <p className="px-2 text-xs text-ink-secondary">Usage interne</p>
    </div>
  )
}

function MobileNavigation() {
  const [open, setOpen] = useState(false)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-secondary hover:bg-muted lg:hidden"
          aria-label="Ouvrir la navigation"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40 lg:hidden" />
        <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-64 border-r border-border bg-surface shadow-pop lg:hidden">
          <Dialog.Title className="sr-only">Navigation</Dialog.Title>
          <Dialog.Close asChild>
            <button
              type="button"
              className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-secondary hover:bg-muted"
              aria-label="Fermer la navigation"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </Dialog.Close>
          <SidebarBody onNavigate={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function currentSectionTitle(pathname: string): string {
  if (pathname === '/403') return 'Accès refusé'
  const match = NAV_ITEMS.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
  )
  return match?.label ?? 'GRH'
}

export function AppShell() {
  const location = useLocation()
  const previousPath = useRef(location.pathname)

  useEffect(() => {
    const section = currentSectionTitle(location.pathname)
    document.title =
      section === 'GRH' ? 'GRH — Gestion des ressources humaines' : `${section} — GRH`
    if (previousPath.current === location.pathname) return
    previousPath.current = location.pathname
    // Move focus to the new page and reset the scroll position, as a full
    // navigation would. Screen readers announce the main landmark.
    document.getElementById('contenu')?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary focus:shadow-pop focus:outline-2 focus:outline-primary"
      >
        Aller au contenu
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-border bg-surface lg:block">
        <SidebarBody />
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6">
          <MobileNavigation />
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
            {currentSectionTitle(location.pathname)}
          </p>
          <UserMenu />
        </header>

        <main
          id="contenu"
          tabIndex={-1}
          aria-label="Contenu principal"
          className="mx-auto w-full max-w-7xl px-4 py-6 outline-none sm:px-6 lg:px-8"
        >
          <Suspense fallback={<PageFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
