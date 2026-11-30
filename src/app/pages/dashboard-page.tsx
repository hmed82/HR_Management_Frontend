import { useQuery } from '@tanstack/react-query'
import { Building2, Clock3, UserCircle, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/avatar'
import { ActiveBadge, RoleBadge, StatusBadge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/ui/states'
import { useProfile } from '@/features/auth/hooks'
import { useOverviewCounts } from '@/features/dashboard/hooks'
import { employeesApi, timeEntriesApi } from '@/lib/api/endpoints'
import { useCurrentUser } from '@/lib/auth/session'
import { formatDate, formatDurationFromClocks, formatTime, fullName } from '@/lib/format'
import { queryKeys } from '@/lib/query/keys'

function StatCard({
  label,
  value,
  icon: Icon,
  loading,
}: {
  label: string
  value: number | undefined
  icon: typeof Users
  loading: boolean
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm text-ink-secondary">{label}</p>
          {loading ? (
            <Skeleton className="mt-1 h-7 w-12" />
          ) : (
            <p className="text-2xl font-semibold text-ink">{value ?? '—'}</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export function DashboardPage() {
  const user = useCurrentUser()
  const counts = useOverviewCounts()
  const profile = useProfile()

  const recentEmployees = useQuery({
    queryKey: queryKeys.employees.list({ page: 1, limit: 5, sortBy: 'createdAt:DESC' }),
    queryFn: ({ signal }) =>
      employeesApi.list({ page: 1, limit: 5, sortBy: 'createdAt:DESC' }, signal),
  })

  const recentEntries = useQuery({
    queryKey: queryKeys.timeEntries.list({ page: 1, limit: 5, sortBy: 'date:DESC' }),
    queryFn: ({ signal }) =>
      timeEntriesApi.list({ page: 1, limit: 5, sortBy: 'date:DESC' }, signal),
  })

  const displayName = profile.data?.name?.trim()

  return (
    <div className="space-y-6">
      <PageHeader
        title={displayName ? `Bonjour, ${displayName}` : 'Tableau de bord'}
        description="Vue d’ensemble de votre organisation."
        actions={
          <Link
            to="/profil"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-muted"
          >
            <UserCircle className="h-4 w-4" aria-hidden="true" />
            Mon profil
          </Link>
        }
      />

      {counts.isError ? (
        <ErrorState onRetry={counts.refetch} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Employés"
            value={counts.employees}
            icon={Users}
            loading={counts.isLoading}
          />
          <StatCard
            label="Services"
            value={counts.departments}
            icon={Building2}
            loading={counts.isLoading}
          />
          <StatCard
            label="Pointages"
            value={counts.timeEntries}
            icon={Clock3}
            loading={counts.isLoading}
          />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Derniers employés</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {recentEmployees.isPending ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 3 }, (_, index) => (
                  <Skeleton key={index} className="h-10 w-full" />
                ))}
              </div>
            ) : recentEmployees.isError ? (
              <div className="p-5">
                <ErrorState onRetry={() => void recentEmployees.refetch()} />
              </div>
            ) : recentEmployees.data.data.length === 0 ? (
              <p className="px-5 py-8 text-sm text-ink-secondary">Aucun employé enregistré.</p>
            ) : (
              <ul className="divide-y divide-border">
                {recentEmployees.data.data.map((employee) => {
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

        <Card>
          <CardHeader>
            <CardTitle>Derniers pointages</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {recentEntries.isPending ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 3 }, (_, index) => (
                  <Skeleton key={index} className="h-10 w-full" />
                ))}
              </div>
            ) : recentEntries.isError ? (
              <div className="p-5">
                <ErrorState onRetry={() => void recentEntries.refetch()} />
              </div>
            ) : recentEntries.data.data.length === 0 ? (
              <p className="px-5 py-8 text-sm text-ink-secondary">Aucun pointage enregistré.</p>
            ) : (
              <ul className="divide-y divide-border">
                {recentEntries.data.data.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{formatDate(entry.date)}</p>
                      <p className="truncate text-xs text-ink-secondary">
                        {entry.employee
                          ? fullName(entry.employee)
                          : `Employé supprimé (#${entry.employeeId})`}{' '}
                        · {formatTime(entry.clockIn)} → {formatTime(entry.clockOut)}
                        {entry.clockOut ? ` · ${formatDurationFromClocks(entry.clockIn, entry.clockOut)}` : ''}
                      </p>
                    </div>
                    <StatusBadge status={entry.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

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
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
