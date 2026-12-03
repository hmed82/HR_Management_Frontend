import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Building2,
  Clock3,
  FileSpreadsheet,
  UserCircle,
  UserPlus,
  Users,
  UserCheck,
} from 'lucide-react'
import type { ComponentType, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/avatar'
import { ActiveBadge, Badge, RoleBadge, StatusBadge } from '@/components/ui/badge'
import { ButtonLink } from '@/components/ui/button-link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { useProfile } from '@/features/auth/hooks'
import {
  useDepartmentCounts,
  useEmployeeStats,
  useOverviewCounts,
  useTimeEntryStats,
} from '@/features/dashboard/hooks'
import { employeesApi, timeEntriesApi } from '@/lib/api/endpoints'
import type { TimeEntry, TimeEntryStatus } from '@/lib/api/types'
import { useCurrentUser } from '@/lib/auth/session'
import {
  formatDate,
  formatDurationFromClocks,
  formatNumber,
  formatTime,
  fullName,
} from '@/lib/format'
import { queryKeys } from '@/lib/query/keys'

const STATUS_ORDER: TimeEntryStatus[] = ['COMPLETE', 'INCOMPLETE', 'INVALID']

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  loading,
  to,
}: {
  label: string
  value: number | undefined
  hint?: ReactNode
  icon: ComponentType<{ className?: string }>
  loading: boolean
  to?: string
}) {
  const body = (
    <Card className={to ? 'transition-colors hover:border-primary/40' : undefined}>
      <CardContent className="flex items-center gap-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm text-ink-secondary">{label}</p>
          {loading ? (
            <Skeleton className="mt-1 h-7 w-12" />
          ) : (
            <p className="text-2xl font-semibold text-ink">{value ?? '—'}</p>
          )}
          {hint ? (
            <div className="mt-0.5 text-xs text-ink-secondary">{hint}</div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
  return to ? (
    <Link to={to} className="block rounded-card">
      {body}
      <span className="sr-only"> — voir le détail</span>
    </Link>
  ) : (
    body
  )
}

function StatusBreakdown({
  counts,
  loading,
}: {
  counts: Array<{ status: TimeEntryStatus; count: number }> | undefined
  loading: boolean
}) {
  const byStatus = new Map(counts?.map((entry) => [entry.status, entry.count]))
  return (
    <Card>
      <CardContent className="space-y-2.5">
        <p className="text-sm text-ink-secondary">Répartition des pointages</p>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-3/4" />
          </div>
        ) : (
          STATUS_ORDER.map((status) => (
            <div key={status} className="flex items-center justify-between gap-2">
              <StatusBadge status={status} />
              <span className="text-sm font-medium text-ink tabular-nums">
                {formatNumber(byStatus.get(status) ?? 0)}
              </span>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}

function DepartmentBars() {
  const stats = useEmployeeStats(true)
  const departments = stats.data?.byDepartment ?? []
  const max = Math.max(...departments.map((department) => department.count), 1)

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>Employés par service</CardTitle>
        <Link
          to="/services"
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          Gérer les services
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>
      <CardContent>
        {stats.isPending ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        ) : stats.isError ? (
          <ErrorState onRetry={() => void stats.refetch()} />
        ) : departments.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-ink-secondary">
              Aucun employé n’est encore rattaché à un service.
            </p>
            <ButtonLink to="/employes?nouveau=1" variant="outline" size="sm">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Ajouter un employé
            </ButtonLink>
          </div>
        ) : (
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {departments.map((department) => (
              <li key={department.departmentId}>
                <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                  <Link
                    to={`/employes?service=${department.departmentId}`}
                    className="truncate font-medium text-ink underline-offset-2 hover:text-primary hover:underline"
                  >
                    {department.departmentName}
                  </Link>
                  <span className="shrink-0 text-ink-secondary tabular-nums">
                    {formatNumber(department.count)} employé{department.count > 1 ? 's' : ''}
                  </span>
                </div>
                <div
                  className="h-2 overflow-hidden rounded-full bg-muted"
                  role="presentation"
                >
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.max(4, (department.count / max) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function DepartmentCounts() {
  const isAdmin = useCurrentUser()?.role === 'admin'
  const departments = useDepartmentCounts()
  const rows = departments.data?.data ?? []

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>Effectifs par service</CardTitle>
        <Link
          to="/services"
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          Voir les services
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        {departments.isPending ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        ) : departments.isError ? (
          <div className="p-5">
            <ErrorState onRetry={() => void departments.refetch()} />
          </div>
        ) : rows.length === 0 ? (
          <div className="space-y-3 px-5 py-8">
            <p className="text-sm text-ink-secondary">Aucun service enregistré.</p>
            {isAdmin ? (
              <ButtonLink to="/services?nouveau=1" variant="outline" size="sm">
                <Building2 className="h-4 w-4" aria-hidden="true" />
                Créer un service
              </ButtonLink>
            ) : null}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((department) => (
              <li key={department.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <Link
                  to={`/employes?service=${department.id}`}
                  className="truncate text-sm font-medium text-ink underline-offset-2 hover:text-primary hover:underline"
                >
                  {department.name}
                </Link>
                <Badge variant="outline">
                  <Users className="h-3 w-3" aria-hidden="true" />
                  {formatNumber(department.employeeCount ?? 0)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function RecentEmployees() {
  const isAdmin = useCurrentUser()?.role === 'admin'
  const query = useQuery({
    queryKey: queryKeys.employees.list({ page: 1, limit: 5, sortBy: 'createdAt:DESC' }),
    queryFn: ({ signal }) =>
      employeesApi.list({ page: 1, limit: 5, sortBy: 'createdAt:DESC' }, signal),
  })

  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-2">
        <CardTitle>Derniers employés</CardTitle>
        <Link
          to="/employes"
          className="text-sm font-medium text-primary hover:underline"
        >
          Tout voir
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        {query.isPending ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : query.isError ? (
          <div className="p-5">
            <ErrorState onRetry={() => void query.refetch()} />
          </div>
        ) : query.data.data.length === 0 ? (
          <div className="space-y-3 px-5 py-8">
            <p className="text-sm text-ink-secondary">Aucun employé enregistré.</p>
            {isAdmin ? (
              <ButtonLink to="/employes?nouveau=1" variant="outline" size="sm">
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Ajouter un employé
              </ButtonLink>
            ) : null}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {query.data.data.map((employee) => {
              const name = fullName(employee)
              return (
                <li key={employee.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar name={name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/employes/${employee.id}`}
                      className="block truncate text-sm font-medium text-ink underline-offset-2 hover:text-primary hover:underline"
                    >
                      {name}
                    </Link>
                    <p className="truncate text-xs text-ink-secondary">
                      {employee.department?.name ?? 'Sans service'}
                    </p>
                  </div>
                  <ActiveBadge active={employee.isActive} />
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function EntryLine({ entry }: { entry: TimeEntry }) {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">
          {entry.employee ? (
            <Link
              to={`/employes/${entry.employee.id}`}
              className="underline-offset-2 hover:text-primary hover:underline"
            >
              {fullName(entry.employee)}
            </Link>
          ) : (
            <span className="text-ink-secondary">Employé supprimé</span>
          )}
        </p>
        <p className="truncate text-xs text-ink-secondary">
          {formatDate(entry.date)} · {formatTime(entry.clockIn)} →{' '}
          {formatTime(entry.clockOut)}
          {entry.clockOut
            ? ` · ${formatDurationFromClocks(entry.clockIn, entry.clockOut)}`
            : ''}
        </p>
      </div>
      <StatusBadge status={entry.status} />
    </li>
  )
}

function RecentEntries() {
  const isAdmin = useCurrentUser()?.role === 'admin'
  const query = useQuery({
    queryKey: queryKeys.timeEntries.list({ page: 1, limit: 5, sortBy: 'date:DESC' }),
    queryFn: ({ signal }) =>
      timeEntriesApi.list({ page: 1, limit: 5, sortBy: 'date:DESC' }, signal),
  })

  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-2">
        <CardTitle>Derniers pointages</CardTitle>
        <Link
          to="/pointages"
          className="text-sm font-medium text-primary hover:underline"
        >
          Tout voir
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        {query.isPending ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : query.isError ? (
          <div className="p-5">
            <ErrorState onRetry={() => void query.refetch()} />
          </div>
        ) : query.data.data.length === 0 ? (
          <div className="space-y-3 px-5 py-8">
            <p className="text-sm text-ink-secondary">Aucun pointage enregistré.</p>
            {isAdmin ? (
              <ButtonLink to="/pointages?nouveau=1" variant="outline" size="sm">
                <Clock3 className="h-4 w-4" aria-hidden="true" />
                Saisir un pointage
              </ButtonLink>
            ) : null}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {query.data.data.map((entry) => (
              <EntryLine key={entry.id} entry={entry} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

const QUICK_ACTIONS = [
  {
    to: '/employes?nouveau=1',
    label: 'Nouvel employé',
    description: 'Ajouter une fiche au registre',
    icon: UserPlus,
  },
  {
    to: '/pointages?nouveau=1',
    label: 'Nouveau pointage',
    description: 'Saisir une arrivée ou un départ',
    icon: Clock3,
  },
  {
    to: '/pointages/import',
    label: 'Importer des pointages',
    description: 'Charger un fichier Excel',
    icon: FileSpreadsheet,
  },
  {
    to: '/services',
    label: 'Gérer les services',
    description: 'Créer ou renommer un service',
    icon: Building2,
  },
  {
    to: '/utilisateurs',
    label: 'Gérer les utilisateurs',
    description: 'Comptes et rôles d’accès',
    icon: Users,
  },
] as const

function QuickActions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Actions rapides</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {QUICK_ACTIONS.map((action) => (
          <Link
            key={action.to}
            to={action.to}
            className="flex items-start gap-3 rounded-lg border border-border px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-primary-soft/40"
          >
            <action.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-ink">{action.label}</span>
              <span className="block text-xs text-ink-secondary">{action.description}</span>
            </span>
          </Link>
        ))}
      </CardContent>
    </Card>
  )
}

function AccountCard() {
  const user = useCurrentUser()
  const profile = useProfile()
  return (
    <Card>
      <CardHeader>
        <CardTitle>Votre compte</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar name={profile.data?.name ?? user?.email ?? '?'} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">
              {profile.data?.name ?? 'Nom non renseigné'}
            </p>
            <p className="truncate text-xs text-ink-secondary">{user?.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          {user ? <RoleBadge role={user.role} /> : null}
          {profile.data ? <ActiveBadge active={profile.data.isActive} /> : null}
          <ButtonLink variant="outline" size="sm" to="/profil">
            <UserCircle className="h-4 w-4" aria-hidden="true" />
            Mon profil
          </ButtonLink>
        </div>
      </CardContent>
    </Card>
  )
}

export function DashboardPage() {
  const user = useCurrentUser()
  const isAdmin = user?.role === 'admin'
  const profile = useProfile()
  const counts = useOverviewCounts(!isAdmin)
  const employeeStats = useEmployeeStats(isAdmin)
  const entryStats = useTimeEntryStats(isAdmin)

  const displayName = profile.data?.name?.trim()
  const statsError = isAdmin && (employeeStats.isError || entryStats.isError)

  return (
    <div className="space-y-6">
      <PageHeader
        title={displayName ? `Bonjour, ${displayName}` : 'Tableau de bord'}
        description="Vue d’ensemble de votre organisation."
        actions={
          isAdmin ? (
            <ButtonLink to="/pointages/import" variant="outline">
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              Importer des pointages
            </ButtonLink>
          ) : (
            <ButtonLink to="/profil" variant="outline">
              <UserCircle className="h-4 w-4" aria-hidden="true" />
              Mon profil
            </ButtonLink>
          )
        }
      />

      {isAdmin ? (
        statsError ? (
          <ErrorState
            title="Statistiques indisponibles"
            description="Les indicateurs n’ont pas pu être chargés. Réessayez dans un instant."
            onRetry={() => {
              void employeeStats.refetch()
              void entryStats.refetch()
            }}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Employés"
              value={employeeStats.data?.total}
              icon={Users}
              loading={employeeStats.isPending}
              to="/employes"
            />
            <StatCard
              label="Actifs / inactifs"
              value={employeeStats.data?.active}
              hint={
                employeeStats.data
                  ? `${formatNumber(employeeStats.data.inactive)} inactif${
                      employeeStats.data.inactive > 1 ? 's' : ''
                    }`
                  : undefined
              }
              icon={UserCheck}
              loading={employeeStats.isPending}
              to="/employes?statut=inactif"
            />
            <StatCard
              label="Pointages"
              value={entryStats.data?.total}
              icon={Clock3}
              loading={entryStats.isPending}
              to="/pointages"
            />
            <StatusBreakdown
              counts={entryStats.data?.byStatus}
              loading={entryStats.isPending}
            />
          </div>
        )
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Employés"
            value={counts.employees}
            icon={Users}
            loading={counts.isLoading}
            to="/employes"
          />
          <StatCard
            label="Services"
            value={counts.departments}
            icon={Building2}
            loading={counts.isLoading}
            to="/services"
          />
          <StatCard
            label="Pointages"
            value={counts.timeEntries}
            icon={Clock3}
            loading={counts.isLoading}
            to="/pointages"
          />
        </div>
      )}

      {isAdmin ? (
        <>
          <QuickActions />
          {employeeStats.isError ? null : <DepartmentBars />}
        </>
      ) : counts.isError ? (
        <ErrorState
          title="Statistiques indisponibles"
          description="Les effectifs n’ont pas pu être chargés. Réessayez dans un instant."
          onRetry={counts.refetch}
        />
      ) : (
        <DepartmentCounts />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <RecentEmployees />
        <RecentEntries />
      </div>

      {isAdmin ? null : <AccountCard />}
    </div>
  )
}
