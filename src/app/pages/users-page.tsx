import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { MoreHorizontal, Pencil, Plus, ShieldCheck, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { ActiveBadge, Badge, RoleBadge } from '@/components/ui/badge'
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
import { DeleteUserDialog } from '@/features/users/delete-user-dialog'
import { useUsers } from '@/features/users/hooks'
import { UserFormDialog } from '@/features/users/user-form-dialog'
import type { ListQuery, User } from '@/lib/api/types'
import { useCurrentUser } from '@/lib/auth/session'
import { formatDate } from '@/lib/format'
import { useListParams } from '@/lib/hooks/use-list-params'

const LIMITS = [10, 20, 50, 100] as const

function UserActions({
  user,
  isSelf,
  onEdit,
  onDelete,
}: {
  user: User
  isSelf: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Actions pour ${user.name ?? user.email}`}>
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
            onSelect={onEdit}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-ink outline-none data-[highlighted]:bg-muted"
          >
            <Pencil className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
            Modifier
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={onDelete}
            disabled={isSelf}
            title={isSelf ? 'Vous ne pouvez pas supprimer votre propre compte.' : undefined}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-danger outline-none data-[highlighted]:bg-danger-soft data-[disabled]:cursor-not-allowed data-[disabled]:text-ink-disabled"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Supprimer
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function UserIdentity({ user, selfId }: { user: User; selfId?: number }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className={user.name ? 'font-medium text-ink' : 'text-ink-secondary'}>
        {user.name ?? 'Sans nom'}
      </span>
      {user.id === selfId ? <Badge variant="primary">Vous</Badge> : null}
    </div>
  )
}

export function UsersPage() {
  const current = useCurrentUser()
  const list = useListParams({
    defaultSort: 'id',
    defaultDirection: 'ASC',
    extraKeys: ['role'],
  })

  const query: ListQuery = {
    page: list.page,
    limit: list.limit,
    sortBy: list.sortBy,
    search: list.search.trim() || undefined,
    filters: {
      role: list.extra.role || undefined,
    },
  }

  const users = useUsers(query)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [deleting, setDeleting] = useState<User | null>(null)

  const rows = users.data?.data ?? []
  const meta = users.data?.meta
  const hasFilters = Boolean(list.search.trim()) || Boolean(list.extra.role)

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (user: User) => {
    setEditing(user)
    setFormOpen(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Utilisateurs"
        description="Les comptes qui peuvent accéder à la gestion RH."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nouvel utilisateur
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <SearchInput
              value={list.search}
              onChange={list.setSearch}
              placeholder="Rechercher un utilisateur…"
              label="Rechercher un utilisateur"
            />

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={list.extra.role || 'all'}
                onValueChange={(value) => list.setExtra('role', value === 'all' ? '' : value)}
              >
                <SelectTrigger className="w-full sm:w-48" aria-label="Filtrer par rôle">
                  <SelectValue placeholder="Tous les rôles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les rôles</SelectItem>
                  <SelectItem value="admin">Administrateurs</SelectItem>
                  <SelectItem value="user">Utilisateurs</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={String(list.limit)}
                onValueChange={(value) => list.setLimit(Number(value))}
              >
                <SelectTrigger className="w-full sm:w-28" aria-label="Utilisateurs par page">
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

        {users.isError ? (
          <div className="p-5">
            <ErrorState onRetry={() => void users.refetch()} />
          </div>
        ) : users.isPending ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
              title={hasFilters ? 'Aucun utilisateur trouvé' : 'Aucun utilisateur'}
              description={
                hasFilters
                  ? 'Aucun compte ne correspond à cette recherche ou à ce rôle.'
                  : 'Créez un premier compte pour donner accès à l’application.'
              }
              action={
                hasFilters ? (
                  <Button variant="outline" size="sm" onClick={list.reset}>
                    Réinitialiser les filtres
                  </Button>
                ) : (
                  <Button size="sm" onClick={openCreate}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Créer un utilisateur
                  </Button>
                )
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
                      label="Nom"
                      column="name"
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
                    <TableHead>Rôle</TableHead>
                    <TableHead>Statut</TableHead>
                    <SortableHead
                      label="Créé le"
                      column="createdAt"
                      sortBy={list.sortColumn}
                      direction={list.sortDirection}
                      onSort={list.toggleSort}
                    />
                    <TableHead className="w-12">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </tr>
                </TableHeader>
                <TableBody>
                  {rows.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <UserIdentity user={user} selfId={current?.id} />
                      </TableCell>
                      <TableCell className="text-ink-secondary">{user.email}</TableCell>
                      <TableCell>
                        <RoleBadge role={user.role} />
                      </TableCell>
                      <TableCell>
                        <ActiveBadge active={user.isActive} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-ink-secondary">
                        {formatDate(user.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <UserActions
                          user={user}
                          isSelf={user.id === current?.id}
                          onEdit={() => openEdit(user)}
                          onDelete={() => setDeleting(user)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrapper>

            <ul className="divide-y divide-border md:hidden">
              {rows.map((user) => (
                <li key={user.id} className="flex gap-3 p-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <UserIdentity user={user} selfId={current?.id} />
                    <p className="truncate text-xs text-ink-secondary">{user.email}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <RoleBadge role={user.role} />
                      <ActiveBadge active={user.isActive} />
                      <span className="text-xs text-ink-secondary">
                        Créé le {formatDate(user.createdAt)}
                      </span>
                    </div>
                  </div>
                  <UserActions
                    user={user}
                    isSelf={user.id === current?.id}
                    onEdit={() => openEdit(user)}
                    onDelete={() => setDeleting(user)}
                  />
                </li>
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

      <UserFormDialog open={formOpen} onOpenChange={setFormOpen} user={editing} />
      <DeleteUserDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
        user={deleting}
        selfId={current?.id}
      />
    </div>
  )
}
