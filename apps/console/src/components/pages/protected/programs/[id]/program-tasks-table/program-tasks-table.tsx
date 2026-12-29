'use client'

import { useOrgMemberMap } from '@/lib/graphql-hooks/member'
import { CardTitle } from '@theopenlane/ui/cardpanel'
import React, { useMemo } from 'react'
import NextLink from 'next/link'
import { Link } from '@/components/shared/link/link'
import { formatDate } from '@/utils/date'
import { Button } from '@theopenlane/ui/button'
import { DataTable } from '@theopenlane/ui/data-table'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import type { AuthorUser } from '@/lib/authors'
import { UserCell } from '@/components/shared/crud-base/columns/user-cell'
import { useTasksWithFilter } from '@/lib/graphql-hooks/task.ts'
import { OrderDirection, TaskOrderField, TaskTaskStatus, type TaskWhereInput } from '@repo/codegen/src/schema'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { TASK_SORT_FIELDS } from '../../../tasks/table/table-config.ts'
import { useParams } from 'next/navigation'
import Frame from '@/assets/Frame'
import { TaskStatusIconMapper } from '@/components/shared/enum-mapper/task-enum'
import { saveFilters, type TFilterState } from '@/components/shared/table-filter/filter-storage.ts'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { TASK_KIND_ENUM, useGetCustomTypeEnums } from '@/lib/graphql-hooks/custom-type-enum.ts'
import { CustomTypeEnumValue } from '@/components/shared/custom-type-enum-chip/custom-type-enum-chip.tsx'
import { getEnumLabel } from '@/components/shared/enum-mapper/common-enum'
import { useOrganization } from '@/hooks/useOrganization'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'

type FormattedTask = {
  id: string
  title: string
  taskKindName: string
  status: TaskTaskStatus
  due?: string
  assignee?: AuthorUser | null
}

const ProgramTasksTable = () => {
  const { currentOrgId } = useOrganization()
  const { id } = useParams<{ id: string | undefined }>()
  const [pagination, setPagination] = useOrgTablePagination(
    {
      ...DEFAULT_PAGINATION,
      pageSize: 5,
      query: { first: 5 },
    },
    TableKeyEnum.PROGRAM_TASKS,
  )

  const { enumOptions: taskKindOptions } = useGetCustomTypeEnums({
    where: TASK_KIND_ENUM,
  })

  const columns: ColumnDef<FormattedTask>[] = useMemo(
    () => [
      {
        header: 'Title',
        accessorKey: 'title',
        cell: ({ row }) => {
          const task = row.original
          return <Link href={`/automation/tasks?id=${task.id}`}>{task.title}</Link>
        },
      },
      {
        header: 'Type',
        accessorKey: 'taskKindName',
        cell: ({ cell }) => <CustomTypeEnumValue value={(cell.getValue() as string) ?? ''} options={taskKindOptions} placeholder="Select" />,
      },

      {
        header: 'Status',
        accessorKey: 'status',
        cell: ({ row }) => {
          const status = row.original.status
          const icon = TaskStatusIconMapper[status] ?? null

          return (
            <span className="flex items-center gap-2 capitalize">
              {icon}
              {getEnumLabel(status)}
            </span>
          )
        },
      },
      {
        header: 'Due Date',
        accessorKey: 'due',
        cell: ({ row }) => {
          const due = row.original.due
          return formatDate(due)
        },
      },
      {
        header: 'Assignee',
        accessorKey: 'assignee',
        cell: ({ row }) => {
          const assignee = row.original.assignee
          return <UserCell user={assignee} fallback="—" />
        },
      },
    ],
    [taskKindOptions],
  )

  const where: TaskWhereInput = id
    ? {
        hasProgramsWith: [{ id }],
        statusNotIn: [TaskTaskStatus.COMPLETED, TaskTaskStatus.WONT_DO],
      }
    : {}
  const [orderBy, setOrderBy] = useOrgTableSort(TableKeyEnum.PROGRAM, TaskOrderField, [
    {
      field: TaskOrderField.due,
      direction: OrderDirection.ASC,
    },
  ])

  const { data, tasks, isLoading, isFetching } = useTasksWithFilter({ where, pagination, orderBy, enabled: !!id })

  const { userMap } = useOrgMemberMap(tasks.map((task) => task.assigneeID))
  const formattedTasks: FormattedTask[] = useMemo(() => {
    return tasks.map((task) => ({
      id: task.id,
      title: task.title,
      taskKindName: task.taskKindName ?? '—',
      status: task.status,
      due: task.due ?? undefined,
      assignee: userMap[task.assigneeID ?? ''] ?? task.assignee,
    }))
  }, [tasks, userMap])

  const handleClick = () => {
    if (!id) {
      return
    }

    const filters: TFilterState = {
      hasProgramsWith: [id],
    }

    saveFilters(TableKeyEnum.TASK, filters, currentOrgId)
  }

  return (
    <div className="p-6 bg-card rounded-lg">
      <div className="flex justify-between items-center mb-4">
        <CardTitle as="h2" className="p-0">
          Outstanding tasks
        </CardTitle>
        <NextLink href={`/automation/tasks`} onClick={handleClick}>
          <Button variant="secondary" icon={<Frame size={16} />} iconPosition="left">
            View Tasks
          </Button>
        </NextLink>
      </div>

      <DataTable
        columns={columns}
        data={formattedTasks}
        pagination={pagination}
        onPaginationChange={setPagination}
        paginationMeta={{ totalCount: data?.tasks.totalCount, pageInfo: data?.tasks?.pageInfo, isLoading: isFetching }}
        loading={isLoading}
        sortFields={TASK_SORT_FIELDS}
        onSortChange={setOrderBy}
        sorting={orderBy}
        tableKey={TableKeyEnum.PROGRAM}
      />
    </div>
  )
}

export default ProgramTasksTable
