import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { timeEntriesApi } from '@/lib/api/endpoints'
import type {
  CreateTimeEntryInput,
  ImportResult,
  ListQuery,
  Paginated,
  TimeEntry,
  UpdateTimeEntryInput,
} from '@/lib/api/types'
import { queryKeys } from '@/lib/query/keys'

export function useTimeEntries(query: ListQuery) {
  return useQuery<Paginated<TimeEntry>>({
    queryKey: queryKeys.timeEntries.list(query),
    queryFn: ({ signal }) => timeEntriesApi.list(query, signal),
    placeholderData: (previous) => previous,
  })
}

function useInvalidateTimeEntries() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.timeEntries.root })
    void queryClient.invalidateQueries({ queryKey: queryKeys.timeEntries.stats })
  }
}

export function useCreateTimeEntry() {
  const invalidate = useInvalidateTimeEntries()
  return useMutation({
    mutationFn: (input: CreateTimeEntryInput) => timeEntriesApi.create(input),
    onSuccess: invalidate,
  })
}

export function useUpdateTimeEntry() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateTimeEntries()

  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateTimeEntryInput }) =>
      timeEntriesApi.update(id, input),
    onSuccess: (entry) => {
      queryClient.setQueryData<TimeEntry>(queryKeys.timeEntries.detail(entry.id), entry)
      invalidate()
    },
  })
}

export function useDeleteTimeEntry() {
  const invalidate = useInvalidateTimeEntries()
  return useMutation({
    mutationFn: (id: number) => timeEntriesApi.remove(id),
    onSuccess: invalidate,
  })
}

export function useBulkDeleteTimeEntries() {
  const invalidate = useInvalidateTimeEntries()
  return useMutation({
    mutationFn: (ids: number[]) => timeEntriesApi.bulkRemove(ids),
    onSuccess: invalidate,
  })
}

/**
 * Bulk import from Excel. The server is all-or-nothing, so a successful
 * mutation invalidates every list and the stats overview.
 */
export function useImportTimeEntries() {
  const invalidate = useInvalidateTimeEntries()
  return useMutation<ImportResult, unknown, File>({
    mutationFn: (file: File) => timeEntriesApi.importExcel(file),
    onSuccess: invalidate,
  })
}
