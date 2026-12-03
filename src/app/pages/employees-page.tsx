import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Eye, MoreHorizontal, Pencil, Plus, Trash2, UserRound, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/ui/avatar'
import { ActiveBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { Pagination } from '@/components/ui/pagination'
import { SearchInput } from '@/components/ui/search-input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState, ErrorState } from '@/components/ui/states'
import {
  SortableHead,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableWrapper,
} from '@/components/ui/table'
import { useDepartmentOptions } from '@/features/departments/hooks'
import { DeleteEmployeeDialog } from '@/features/employees/delete-employee-dialog'
import { EmployeeFormDialog } from '@/features/employees/employee-form-dialog'
import { useEmployees } from '@/features/employees/hooks'
import type { Employee, ListQuery } from '@/lib/api/types'
import { useCurrentUser } from '@/lib/auth/session'
import { formatDate, fullName } from '@/lib/format'
import { useCreateParam } from '@/lib/hooks/use-create-param'
import { useListParams } from '@/lib/hooks/use-list-params'

const LIMITS = [10, 20, 50, 100] as const

function EmployeeActions({
  employee,
  onEdit,
  onDelete,
  onView,
}: {
  employee: Employee
  onEdit: () => void
  onDelete: () => void
  onView: () => void
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Actions pour ${fullName(employee)}`}
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="z-50 min-w-44 rounded-lg border border-border bg-surface p-1 shadow-pop"
        >
          <DropdownMenu.Item
            onSelect={onView}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-ink outline-none data-[highlighted]:bg-muted"
          >
            <Eye className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
            Voir la fiche
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={onEdit}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-ink outline-none data-[highlighted]:bg-muted"
          >
            <Pencil className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
            Modifier
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={onDelete}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-danger outline-none data-[highlighted]:bg-danger-soft"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Supprimer
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

export function EmployeesPage() {
  const navigate = useNavigate()
  const user = useCurrentUser()
  const isAdmin = user?.role === 'admin'
  const list = useListParams({
    defaultSort: 'lastName',
    defaultDirection: 'ASC',
    extraKeys: ['service', 'statut'],
  })

  const departments = useDepartmentOptions()
  const query: ListQuery = {
    page: list.page,
    limit: list.limit,
    sortBy: list.sortBy,
    search: list.search.trim() || undefined,
    filters: {
      departmentId: list.extra.service ? Number(list.extra.service) : undefined,
      // Quirk: the API only matches `1`/`0`, not `true`/`false`.
      isActive: list.extra.statut === 'actif' ? 1 : list.extra.statut === 'inactif' ? 0 : undefined,
    },
  }

  const employees = useEmployees(query)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [deleting, setDeleting] = useState<Employee | null>(null)

  const rows = employees.data?.data ?? []
  const meta = employees.data?.meta
  const hasFilters =
    Boolean(list.search.trim()) || Boolean(list.extra.service) || Boolean(list.extra.statut)

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (employee: Employee) => {
    setEditing(employee)
    setFormOpen(true)
  }

  useCreateParam(openCreate, isAdmin)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employés"
        description="Le registre du personnel, par service et par statut."
        actions={
          isAdmin ? (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nouvel employé
            </Button>
          ) : undefined
        }
      />

      <Card>
        <div className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <SearchInput
              value={list.search}
              onChange={list.setSearch}
              placeholder="Rechercher un employé…"
              label="Rechercher un employé"
            />

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={list.extra.service || 'all'}
                onValueChange={(value) =>
                  list.setExtra('service', value === 'all' ? '' : value)
                }
              >
                <SelectTrigger className="w-full sm:w-48" aria-label="Filtrer par service">
                  <SelectValue placeholder="Tous les services" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les services</SelectItem>
                  {(departments.data ?? []).map((department) => (
                    <SelectItem key={department.id} value={String(department.id)}>
                      {department.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={list.extra.statut || 'all'}
                onValueChange={(value) =>
                  list.setExtra('statut', value === 'all' ? '' : value)
                }
              >
                <SelectTrigger className="w-full sm:w-40" aria-label="Filtrer par statut">
                  <SelectValue placeholder="Tous les statuts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  <SelectItem value="actif">Actifs</SelectItem>
                  <SelectItem value="inactif">Inactifs</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={String(list.limit)}
                onValueChange={(value) => list.setLimit(Number(value))}
              >
                <SelectTrigger className="w-full sm:w-28" aria-label="Employés par page">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LIMITS.map((limit) => (
                    <SelectItem key={limit} value={String(limit)}>
                      {limit} / page
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {hasFilters ? (
                <Button variant="ghost" size="sm" onClick={list.reset}>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Réinitialiser
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {employees.isError ? (
          <div className="p-5">
            <ErrorState onRetry={() => void employees.refetch()} />
          </div>
        ) : employees.isPending ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<UserRound className="h-5 w-5" aria-hidden="true" />}
              title={hasFilters ? 'Aucun employé trouvé' : 'Aucun employé pour le moment'}
              description={
                hasFilters
                  ? 'Aucun employé ne correspond à ces critères. Modifiez la recherche ou les filtres.'
                  : 'Ajoutez un premier employé pour commencer le suivi du personnel.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={list.reset}>
                    Réinitialiser les filtres
                  </Button>
                ) : isAdmin ? (
                  <Button size="sm" onClick={openCreate}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Ajouter un employé
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <TableWrapper className="hidden md:block">
              <Table>
                <TableHeader>
                  <tr>
                    <SortableHead
                      label="Employé"
                      column="lastName"
                      sortBy={list.sortColumn}
                      direction={list.sortDirection}
                      onSort={list.toggleSort}
                    />
                    <SortableHead
                      label="E-mail"
                      column="email"
                      sortBy={list.sortColumn}
                      direction={list.sortDirection}
                      onSort={list.toggleSort}
                    />
                    <TableHead>Téléphone</TableHead>
                    <TableHead>Service</TableHead>
                    <SortableHead
                      label="Embauche"
                      column="hireDate"
                      sortBy={list.sortColumn}
                      direction={list.sortDirection}
                      onSort={list.toggleSort}
                    />
                    <TableHead>Statut</TableHead>
                    {isAdmin ? (
                      <TableHead className="w-12">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    ) : null}
                  </tr>
                </TableHeader>
                <TableBody>
                  {rows.map((employee) => {
                    const name = fullName(employee)
                    return (
                      <TableRow key={employee.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar name={name} size="sm" />
                            <div className="min-w-0">
                              <Link
                                to={`/employes/${employee.id}`}
                                className="font-medium text-ink underline-offset-2 hover:text-primary hover:underline"
                              >
                                {name}
                              </Link>
                              <p className="text-xs text-ink-secondary">#{employee.id}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-ink-secondary">
                          {employee.email || '—'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-ink-secondary">
                          {employee.phone || '—'}
                        </TableCell>
                        <TableCell className="text-ink-secondary">
                          {employee.department?.name ?? '—'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-ink-secondary">
                          {formatDate(employee.hireDate)}
                        </TableCell>
                        <TableCell>
                          <ActiveBadge active={employee.isActive} />
                        </TableCell>
                        {isAdmin ? (
                          <TableCell className="text-right">
                            <EmployeeActions
                              employee={employee}
                              onEdit={() => openEdit(employee)}
                              onDelete={() => setDeleting(employee)}
                              onView={() => navigate(`/employes/${employee.id}`)}
                            />
                          </TableCell>
                        ) : null}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </TableWrapper>

            <ul className="divide-y divide-border md:hidden">
              {rows.map((employee) => {
                const name = fullName(employee)
                return (
                  <li key={employee.id} className="space-y-2 p-4">
                    <div className="flex items-start gap-3">
                      <Avatar name={name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/employes/${employee.id}`}
                          className="block truncate font-medium text-ink underline-offset-2 hover:text-primary hover:underline"
                        >
                          {name}
                        </Link>
                        <p className="truncate text-xs text-ink-secondary">
                          {employee.department?.name ?? 'Sans service'}
                        </p>
                      </div>
                      <ActiveBadge active={employee.isActive} />
                      {isAdmin ? (
                        <EmployeeActions
                          employee={employee}
                          onEdit={() => openEdit(employee)}
                          onDelete={() => setDeleting(employee)}
                          onView={() => navigate(`/employes/${employee.id}`)}
                        />
                      ) : null}
                    </div>
                    <div className="space-y-0.5 text-xs text-ink-secondary">
                      {employee.email ? <p className="truncate">{employee.email}</p> : null}
                      {employee.phone ? <p>{employee.phone}</p> : null}
                      <p>Embauché le {formatDate(employee.hireDate)}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        {meta ? (
          <Pagination
            page={meta.currentPage}
            totalPages={meta.totalPages}
            totalItems={meta.totalItems}
            itemsPerPage={meta.itemsPerPage}
            onPageChange={list.setPage}
          />
        ) : null}
      </Card>

      <EmployeeFormDialog open={formOpen} onOpenChange={setFormOpen} employee={editing} />
      <DeleteEmployeeDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        employee={deleting}
      />
    </div>
  )
}
