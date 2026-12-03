import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Building2, MoreHorizontal, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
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
import { DeleteDepartmentDialog } from '@/features/departments/delete-department-dialog'
import { DepartmentFormDialog } from '@/features/departments/department-form-dialog'
import { useDepartments } from '@/features/departments/hooks'
import type { Department, ListQuery } from '@/lib/api/types'
import { useCurrentUser } from '@/lib/auth/session'
import { formatDate } from '@/lib/format'
import { useCreateParam } from '@/lib/hooks/use-create-param'
import { useListParams } from '@/lib/hooks/use-list-params'

const LIMITS = [10, 20, 50] as const

function DepartmentActions({
  department,
  onEdit,
  onDelete,
}: {
  department: Department
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Actions pour ${department.name}`}>
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={4}
          className="z-50 min-w-40 rounded-lg border border-border bg-surface p-1 shadow-pop"
        >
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

export function DepartmentsPage() {
  const user = useCurrentUser()
  const isAdmin = user?.role === 'admin'
  const list = useListParams({ defaultSort: 'createdAt' })

  const query: ListQuery = {
    page: list.page,
    limit: list.limit,
    sortBy: list.sortBy,
    search: list.search.trim() || undefined,
  }

  const departments = useDepartments(query)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Department | null>(null)
  const [deleting, setDeleting] = useState<Department | null>(null)

  const rows = departments.data?.data ?? []
  const meta = departments.data?.meta
  const hasFilters = Boolean(list.search.trim())

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  useCreateParam(openCreate, isAdmin)

  const openEdit = (department: Department) => {
    setEditing(department)
    setFormOpen(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Services"
        description="Les services organisent les employés par équipe."
        actions={
          isAdmin ? (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nouveau service
            </Button>
          ) : undefined
        }
      />

      <Card>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={list.search}
            onChange={list.setSearch}
            placeholder="Rechercher un service…"
            label="Rechercher un service"
          />
          <div className="flex items-center gap-2">
            <span className="text-xs whitespace-nowrap text-ink-secondary">Par page</span>
            <Select
              value={String(list.limit)}
              onValueChange={(value) => list.setLimit(Number(value))}
            >
              <SelectTrigger className="h-9 w-20" aria-label="Nombre de services par page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LIMITS.map((limit) => (
                  <SelectItem key={limit} value={String(limit)}>
                    {limit}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {departments.isError ? (
          <div className="p-5">
            <ErrorState onRetry={() => void departments.refetch()} />
          </div>
        ) : departments.isPending ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
              title={hasFilters ? 'Aucun service trouvé' : 'Aucun service pour le moment'}
              description={
                hasFilters
                  ? `Aucun service ne correspond à « ${list.search.trim()} ».`
                  : 'Créez un premier service pour y rattacher vos employés.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={() => list.setSearch('')}>
                    Effacer la recherche
                  </Button>
                ) : isAdmin ? (
                  <Button size="sm" onClick={openCreate}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Créer un service
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <TableWrapper className="hidden md:block">
              <Table>
                <TableHeader>
                  <tr>
                    <SortableHead
                      label="Nom"
                      column="name"
                      sortBy={list.sortColumn}
                      direction={list.sortDirection}
                      onSort={list.toggleSort}
                    />
                    <TableHead>Description</TableHead>
                    <TableHead>Employés</TableHead>
                    <SortableHead
                      label="Créé le"
                      column="createdAt"
                      sortBy={list.sortColumn}
                      direction={list.sortDirection}
                      onSort={list.toggleSort}
                    />
                    {isAdmin ? (
                      <TableHead className="w-12">
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    ) : null}
                  </tr>
                </TableHeader>
                <TableBody>
                  {rows.map((department) => (
                    <TableRow key={department.id}>
                      <TableCell className="font-medium">{department.name}</TableCell>
                      <TableCell className="max-w-md">
                        <span className="line-clamp-2 text-ink-secondary" title={department.description ?? undefined}>
                          {department.description || '—'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Link
                          to={`/employes?service=${department.id}`}
                          className="inline-flex rounded-full underline-offset-2 hover:underline"
                        >
                          <Badge variant="outline">
                            <Users className="h-3 w-3" aria-hidden="true" />
                            {department.employeeCount ?? 0}
                          </Badge>
                          <span className="sr-only">
                            — voir les employés du service {department.name}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-ink-secondary">
                        {formatDate(department.createdAt)}
                      </TableCell>
                      {isAdmin ? (
                        <TableCell className="text-right">
                          <DepartmentActions
                            department={department}
                            onEdit={() => openEdit(department)}
                            onDelete={() => setDeleting(department)}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrapper>

            {/* Mobile cards */}
            <ul className="divide-y divide-border md:hidden">
              {rows.map((department) => (
                <li key={department.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{department.name}</p>
                      <p className="text-xs text-ink-secondary">
                        Créé le {formatDate(department.createdAt)}
                      </p>
                    </div>
                    {isAdmin ? (
                      <DepartmentActions
                        department={department}
                        onEdit={() => openEdit(department)}
                        onDelete={() => setDeleting(department)}
                      />
                    ) : null}
                  </div>
                  {department.description ? (
                    <p className="text-sm text-ink-secondary">{department.description}</p>
                  ) : null}
                  <Link
                    to={`/employes?service=${department.id}`}
                    className="inline-flex w-fit rounded-full underline-offset-2 hover:underline"
                  >
                    <Badge variant="outline">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      {department.employeeCount ?? 0} employé
                      {(department.employeeCount ?? 0) > 1 ? 's' : ''}
                    </Badge>
                    <span className="sr-only">
                      — voir les employés du service {department.name}
                    </span>
                  </Link>                </li>
              ))}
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

      <DepartmentFormDialog open={formOpen} onOpenChange={setFormOpen} department={editing} />
      <DeleteDepartmentDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        department={deleting}
      />
    </div>
  )
}
