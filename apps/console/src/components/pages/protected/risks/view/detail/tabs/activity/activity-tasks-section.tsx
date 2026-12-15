import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useDebounce } from '@uidotdev/usehooks'
import { DataTable } from '@theopenlane/ui/data-table'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useOrganizationMemberOptions } from '@/lib/graphql-hooks/organization'
import { TASK_KIND_ENUM, useGetCustomTypeEnums } from '@/lib/graphql-hooks/custom-type-enum'
import { useDocumentationTasks } from '@/lib/graphql-hooks/documentation'
import type { TaskOrder, TaskWhereInput } from '@repo/codegen/src/schema'
import { OrderDirection, TaskOrderField, TaskTaskStatus } from '@repo/codegen/src/schema'
import { whereGenerator, whereContainsKey } from '@/components/shared/table-filter/where-generator'
import { mergeWhere, SearchFilterBar } from '@/components/shared/crud-base/tabs/shared'
import type { TPagination } from '@theopenlane/ui/pagination-types'
import type { FilterField, WhereCondition } from '@/types'
import { getActivityTaskColumns, getActivityTaskFilterFields, type ActivityTaskRow } from '../../../../../../../shared/crud-base/tabs/activity-tasks-config'
import { TableSkeleton } from '@/components/shared/skeleton/table-skeleton'
import EmptyTabState from '@/components/shared/crud-base/tabs/empty-tab-state'

type ActivityTasksSectionProps = {
  riskId: string
}

const ActivityTasksSection: React.FC<ActivityTasksSectionProps> = ({ riskId }) => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const associationFilter = useMemo(() => {
    return riskId ? { hasRisksWith: [{ id: riskId }] } : {}
  }, [riskId])

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 300)
  const [filters, setFilters] = useState<WhereCondition>({})
  const [pagination, setPagination] = useState<TPagination>(DEFAULT_PAGINATION)
  const [filterFields, setFilterFields] = useState<FilterField[] | null>(null)

  const { orgMembers } = useOrganizationMemberOptions()
  const { enumOptions: taskKindOptions, isSuccess: taskKindsReady } = useGetCustomTypeEnums({
    where: TASK_KIND_ENUM,
  })

  useEffect(() => {
    if (!taskKindsReady) return
    const fields = getActivityTaskFilterFields(taskKindOptions ?? [], orgMembers)
    setFilterFields((prev) => {
      const isSame = prev && JSON.stringify(prev) === JSON.stringify(fields)
      return isSame ? prev : fields
    })
  }, [orgMembers, taskKindOptions, taskKindsReady])

  const where = useMemo(() => {
    const defaultStatuses = Object.values(TaskTaskStatus).filter((status) => status !== TaskTaskStatus.COMPLETED)

    const base: TaskWhereInput = {
      titleContainsFold: debouncedSearch,
    }

    const result = whereGenerator<TaskWhereInput>(filters as TaskWhereInput, (key, value) => {
      return { [key]: value } as TaskWhereInput
    })

    const statusInSet = whereContainsKey(result, 'statusIn')

    const withDefaults = {
      ...base,
      ...(!statusInSet && { statusIn: defaultStatuses }),
      ...result,
    }

    return mergeWhere<TaskWhereInput>([associationFilter as TaskWhereInput, withDefaults])
  }, [filters, debouncedSearch, associationFilter])

  const orderBy = useMemo<TaskOrder[]>(() => [{ field: TaskOrderField.updated_at, direction: OrderDirection.DESC }], [])

  const { tasks, paginationMeta, isLoading, isPlaceholderData } = useDocumentationTasks({
    where,
    orderBy,
    pagination,
    enabled: true,
  })

  const handleFilterChange = useCallback((nextFilters: WhereCondition) => {
    setFilters(nextFilters)
    setPagination(DEFAULT_PAGINATION)
  }, [])

  const handleTaskOpen = useCallback(
    (taskId: string) => {
      const params = new URLSearchParams(searchParams.toString())
      params.set('taskId', taskId)
      router.push(`${pathname}?${params.toString()}`)
    },
    [pathname, router, searchParams],
  )

  const columns = useMemo(() => getActivityTaskColumns(taskKindOptions ?? [], handleTaskOpen), [handleTaskOpen, taskKindOptions])
  const hasSearchOrFilters = search.trim().length > 0 || debouncedSearch.trim().length > 0 || Object.keys(filters).length > 0

  if (isLoading) {
    return <TableSkeleton />
  }

  if (!hasSearchOrFilters && !isPlaceholderData && (tasks?.length ?? 0) === 0) {
    return <EmptyTabState description="Use tasks to track work related to this risk. Add a task to get started." />
  }

  return (
    <div className="space-y-3">
      <TableEmptyStateProvider noun="task" searchTerm={search} onSearchChange={setSearch}>
        <SearchFilterBar
          placeholder="Search tasks"
          isSearching={search !== debouncedSearch}
          searchValue={search}
          onSearchChange={setSearch}
          filterFields={filterFields}
          onFilterChange={handleFilterChange}
        />
        <DataTable<ActivityTaskRow>
          columns={columns}
          data={(tasks ?? []) as ActivityTaskRow[]}
          loading={isLoading}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          tableKey={undefined}
          noDataMarkup={<TableEmptyState />}
        />
      </TableEmptyStateProvider>
    </div>
  )
}

export default ActivityTasksSection
