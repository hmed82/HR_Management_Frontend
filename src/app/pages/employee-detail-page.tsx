import { ArrowLeft, Building2, CalendarDays, Mail, Pencil, Phone, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '@/components/ui/avatar'
import { ActiveBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, ErrorState } from '@/components/ui/states'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DeleteEmployeeDialog } from '@/features/employees/delete-employee-dialog'
import { EmployeeFormDialog } from '@/features/employees/employee-form-dialog'
import { useEmployee } from '@/features/employees/hooks'
import { EmployeeTimeEntries } from '@/features/time-entries/employee-time-entries'
import { ApiError } from '@/lib/api/errors'
import { useCurrentUser } from '@/lib/auth/session'
import { formatDate, formatDateTime, fullName } from '@/lib/format'

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Mail
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-ink-secondary">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-ink-secondary">{label}</p>
        <div className="text-sm break-words text-ink">{children}</div>
      </div>
    </div>
  )
}

export function EmployeeDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const user = useCurrentUser()
  const isAdmin = user?.role === 'admin'
  const id = Number(params.id)
  const employee = useEmployee(id)

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  if (employee.isPending) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-40" />
        <Card>
          <CardContent className="flex items-center gap-4">
            <Skeleton className="h-20 w-20 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-56" />
              <Skeleton className="h-4 w-40" />
            </div>
          </CardContent>
        </Card>
        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-40 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (employee.isError || !employee.data) {
    const notFound =
      employee.error instanceof ApiError && employee.error.status === 404
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => navigate('/employes')}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour aux employés
        </Button>
        {notFound ? (
          <EmptyState
            title="Cet employé n’existe plus"
            description="La fiche a peut-être été supprimée. Revenez à la liste pour poursuivre."
            action={
              <Button variant="outline" size="sm" onClick={() => navigate('/employes')}>
                Voir les employés
              </Button>
            }
          />
        ) : (
          <ErrorState onRetry={() => void employee.refetch()} />
        )}
      </div>
    )
  }

  const person = employee.data
  const name = fullName(person)

  return (
    <div className="space-y-6">
      <Link
        to="/employes"
        className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Retour aux employés
      </Link>

      <PageHeader
        title={name}
        description={`Fiche employé #${person.id}`}
        actions={
          isAdmin ? (
            <>
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Pencil className="h-4 w-4" aria-hidden="true" />
                Modifier
              </Button>
              <Button variant="danger-ghost" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Supprimer
              </Button>
            </>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar name={name} size="xl" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold text-ink">{name}</p>
            <p className="text-sm text-ink-secondary">
              {person.department?.name ?? 'Sans service'}
            </p>
            <div className="mt-2">
              <ActiveBadge active={person.isActive} />
            </div>
          </div>
          <p className="text-xs text-ink-secondary">
            Inscrit le {formatDateTime(person.createdAt)}
          </p>
        </CardContent>
      </Card>

      <Tabs defaultValue="profil">
        <TabsList aria-label="Sections de la fiche employé">
          <TabsTrigger value="profil">Profil</TabsTrigger>
          <TabsTrigger value="pointages">Pointages</TabsTrigger>
        </TabsList>

        <TabsContent value="profil" className="pt-4">
          <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Coordonnées</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <InfoRow icon={Mail} label="Adresse e-mail">
              {person.email ? (
                <a
                  href={`mailto:${person.email}`}
                  className="text-primary underline-offset-2 hover:underline"
                >
                  {person.email}
                </a>
              ) : (
                <span className="text-ink-secondary">Non renseignée</span>
              )}
            </InfoRow>
            <InfoRow icon={Phone} label="Téléphone">
              {person.phone ? (
                <a
                  href={`tel:${person.phone}`}
                  className="text-primary underline-offset-2 hover:underline"
                >
                  {person.phone}
                </a>
              ) : (
                <span className="text-ink-secondary">Non renseigné</span>
              )}
            </InfoRow>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Affectation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <InfoRow icon={Building2} label="Service">
              {person.departmentId ? (
                <Link
                  to={`/employes?service=${person.departmentId}`}
                  className="text-primary underline-offset-2 hover:underline"
                >
                  {person.department?.name ?? `Service #${person.departmentId}`}
                </Link>
              ) : (
                <span className="text-ink-secondary">Sans service</span>
              )}
            </InfoRow>
            <InfoRow icon={CalendarDays} label="Date d’embauche">
              {person.hireDate ? (
                formatDate(person.hireDate)
              ) : (
                <span className="text-ink-secondary">Non renseignée</span>
              )}
            </InfoRow>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Suivi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-ink-secondary">Créé le</p>
              <p className="text-sm text-ink">{formatDateTime(person.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs text-ink-secondary">Dernière modification</p>
              <p className="text-sm text-ink">{formatDateTime(person.updatedAt)}</p>
            </div>
          </CardContent>
        </Card>
          </div>
        </TabsContent>

        <TabsContent value="pointages" className="pt-4">
          <EmployeeTimeEntries employeeId={person.id} isAdmin={isAdmin} />
        </TabsContent>
      </Tabs>

      <EmployeeFormDialog open={editOpen} onOpenChange={setEditOpen} employee={person} />
      <DeleteEmployeeDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        employee={person}
        onDeleted={() => navigate('/employes', { replace: true })}
      />
    </div>
  )
}
