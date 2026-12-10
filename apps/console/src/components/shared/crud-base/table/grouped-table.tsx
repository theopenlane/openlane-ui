'use client'

import React, { useMemo, useState } from 'react'
import { DataTable } from '@theopenlane/ui/data-table'
import { Button } from '@theopenlane/ui/button'
import { type ColumnDef, type ExpandedState, type Row } from '@theopenlane/ui/table-types'
import { type TPagination, type TPaginationMeta } from '@theopenlane/ui/pagination-types'
import { GroupByOrderField, OrderDirection, type GroupByOrder } from '@repo/codegen/src/schema'
import { EXPAND_ROW_COLUMN_SIZE, ExpandAllRowsButton, ExpandRowButton } from '@/components/shared/crud-base/columns/expand-row-button'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { type TTableProps } from '@/components/shared/crud-base/page'
import { type TGroupByOption } from './group-by-select'

export type TGroupKey = string | null

export type TGroupBucket = { key?: TGroupKey; count: number }

export type TUseGroupsArgs<TWhereInput> = {
  where: TWhereInput | null
  orderBy: GroupByOrder
  pagination: TPagination
}

export type TUseGroupsResult<TBucket extends TGroupBucket> = {
  buckets: TBucket[]
  paginationMeta: TPaginationMeta
  isLoading: boolean
  isPlaceholderData: boolean
  error: unknown
}

export type TGroupColumns<TBucket extends TGroupBucket> = { key: ColumnDef<TBucket>; count: ColumnDef<TBucket> }

export type TGroupPreviewProps<TWhereInput, TBucket extends TGroupBucket> = { bucket: TBucket; tableProps: TTableProps<TWhereInput> }

export type TGroupPreview<TWhereInput, TBucket extends TGroupBucket> = {
  size: number
  Component: React.ComponentType<TGroupPreviewProps<TWhereInput, TBucket>>
}

export type TGroupByDefinition<TWhereInput, TBucket extends TGroupBucket = TGroupBucket> = TGroupByOption & {
  emptyKeyLabel: string
  membersWhere: (where: TWhereInput | null, key: TGroupKey) => TWhereInput
  memberColumnVisibility?: Record<string, boolean>
  useGroups: (args: TUseGroupsArgs<TWhereInput>) => TUseGroupsResult<TBucket>
  columns?: (shared: TGroupColumns<TBucket>) => ColumnDef<TBucket>[]
  preview?: TGroupPreview<TWhereInput, TBucket>
  PreviewProvider?: React.ComponentType<{ tableProps: TTableProps<TWhereInput>; children: React.ReactNode }>
}

export type TGroupOrder = Required<GroupByOrder>

export const DEFAULT_GROUP_ORDER: TGroupOrder = { field: GroupByOrderField.COUNT, direction: OrderDirection.DESC }

export type TGroupedTableProps<TWhereInput> = TTableProps<TWhereInput> & {
  countLabel: string
  TableComponent: React.ComponentType<TTableProps<TWhereInput>>
  groupOrder: TGroupOrder
  onGroupOrderChange: (order: TGroupOrder) => void
}

export type TGroupByOptionConfig<TWhereInput> = TGroupByOption & {
  Table: React.ComponentType<TGroupedTableProps<TWhereInput>>
}

export type TGroupByConfig<TWhereInput> = {
  options: TGroupByOptionConfig<TWhereInput>[]
  countLabel: string
}

const BLANK_KEY_LABEL = '(blank)'

const SORT_KEY_BY_FIELD: Record<GroupByOrderField, string> = { [GroupByOrderField.KEY]: 'key', [GroupByOrderField.COUNT]: 'count' }

const FIELD_BY_SORT_KEY: Partial<Record<string, GroupByOrderField>> = { key: GroupByOrderField.KEY, count: GroupByOrderField.COUNT }

const groupRowId = (bucket: TGroupBucket): string => (bucket.key == null ? 'null' : `key:${bucket.key}`)

const groupKeyLabel = (key: TGroupKey | undefined, emptyKeyLabel: string): string => (key == null ? emptyKeyLabel : key.trim() || BLANK_KEY_LABEL)

const nextGroupOrder = (current: TGroupOrder, conditions: { field: string; direction?: OrderDirection }[]): TGroupOrder => {
  const [condition] = conditions
  const field = condition ? FIELD_BY_SORT_KEY[condition.field] : undefined
  if (field) return { field, direction: condition.direction ?? OrderDirection.ASC }
  if (current.field === DEFAULT_GROUP_ORDER.field && current.direction === DEFAULT_GROUP_ORDER.direction) return { ...DEFAULT_GROUP_ORDER, direction: OrderDirection.ASC }
  return DEFAULT_GROUP_ORDER
}

type TGroupMembersProps<TWhereInput> = TTableProps<TWhereInput> & {
  TableComponent: React.ComponentType<TTableProps<TWhereInput>>
}

const GroupMembers = <TWhereInput,>({ TableComponent, ...tableProps }: TGroupMembersProps<TWhereInput>) => {
  const [pagination, setPagination] = useState<TPagination>(DEFAULT_PAGINATION)
  const [orderByFilter, setOrderByFilter] = useState(tableProps.orderByFilter)
  return <TableComponent {...tableProps} orderByFilter={orderByFilter} onSortChange={setOrderByFilter} pagination={pagination} onPaginationChange={setPagination} />
}

type TGroupExpansionProps<TWhereInput, TBucket extends TGroupBucket> = {
  bucket: TBucket
  definition: TGroupByDefinition<TWhereInput, TBucket>
  countLabel: string
  tableProps: TTableProps<TWhereInput>
  TableComponent: React.ComponentType<TTableProps<TWhereInput>>
}

const GroupExpansion = <TWhereInput, TBucket extends TGroupBucket>({ bucket, definition, countLabel, tableProps, TableComponent }: TGroupExpansionProps<TWhereInput, TBucket>) => {
  const [showAll, setShowAll] = useState(false)
  const { preview } = definition
  const noun = countLabel.toLowerCase()
  const memberColumnVisibility = useMemo(() => ({ ...tableProps.columnVisibility, ...definition.memberColumnVisibility }), [tableProps.columnVisibility, definition.memberColumnVisibility])

  return (
    <div className="px-4 py-3">
      <div className="flex flex-col gap-2 rounded-lg border bg-background p-3">
        {preview && !showAll ? (
          <preview.Component bucket={bucket} tableProps={tableProps} />
        ) : (
          <GroupMembers<TWhereInput>
            {...tableProps}
            TableComponent={TableComponent}
            whereFilter={definition.membersWhere(tableProps.whereFilter, bucket.key ?? null)}
            columnVisibility={memberColumnVisibility}
          />
        )}
        {preview && bucket.count > preview.size && (
          <Button variant="link" className="self-start font-normal" onClick={() => setShowAll((current) => !current)}>
            {showAll ? 'Show fewer' : `View all ${bucket.count} ${noun}`}
          </Button>
        )}
      </div>
    </div>
  )
}

type TGroupedTableInternalProps<TWhereInput, TBucket extends TGroupBucket> = TGroupedTableProps<TWhereInput> & {
  definition: TGroupByDefinition<TWhereInput, TBucket>
}

const GroupedTable = <TWhereInput, TBucket extends TGroupBucket>({
  definition,
  countLabel,
  TableComponent,
  groupOrder,
  onGroupOrderChange,
  ...tableProps
}: TGroupedTableInternalProps<TWhereInput, TBucket>) => {
  const { whereFilter, pagination, onPaginationChange } = tableProps
  const whereScope = JSON.stringify(whereFilter)
  const [expanded, setExpanded] = useState<ExpandedState>({})
  const [expansionScope, setExpansionScope] = useState({ where: whereScope, autoExpanded: false })

  const { buckets, paginationMeta, isLoading, isPlaceholderData, error } = definition.useGroups({ where: whereFilter, orderBy: groupOrder, pagination })
  useQueryErrorNotification({ error, description: `Failed to load groups by ${definition.label}` })

  const settledSingleGroup = !isLoading && !isPlaceholderData && paginationMeta.totalCount === 1 && buckets.length === 1 ? buckets[0] : null
  if (expansionScope.where !== whereScope) {
    setExpansionScope({ where: whereScope, autoExpanded: false })
    setExpanded({})
  } else if (settledSingleGroup && !expansionScope.autoExpanded) {
    setExpansionScope({ where: whereScope, autoExpanded: true })
    setExpanded({ [groupRowId(settledSingleGroup)]: true })
  }

  const columns = useMemo<ColumnDef<TBucket>[]>(() => {
    const shared: TGroupColumns<TBucket> = {
      key: {
        accessorKey: 'key',
        header: definition.label,
        size: 320,
        cell: ({ row }) => {
          const { key } = row.original
          return key?.trim() ? key : <span className="whitespace-nowrap italic text-muted-foreground">{groupKeyLabel(key, definition.emptyKeyLabel)}</span>
        },
      },
      count: { accessorKey: 'count', header: countLabel, size: 120 },
    }
    return [
      {
        id: 'expand',
        header: definition.preview ? ({ table }) => <ExpandAllRowsButton table={table} label="groups" /> : '',
        size: EXPAND_ROW_COLUMN_SIZE,
        minSize: EXPAND_ROW_COLUMN_SIZE,
        maxSize: EXPAND_ROW_COLUMN_SIZE,
        enableResizing: false,
        cell: ({ row }) => <ExpandRowButton row={row} label={groupKeyLabel(row.original.key, definition.emptyKeyLabel)} />,
      },
      ...(definition.columns ? definition.columns(shared) : [shared.key, shared.count]),
    ]
  }, [definition, countLabel])

  const renderExpandedRow = (row: Row<TBucket>) => (
    <GroupExpansion<TWhereInput, TBucket> bucket={row.original} definition={definition} countLabel={countLabel} tableProps={tableProps} TableComponent={TableComponent} />
  )

  const table = (
    <DataTable<TBucket>
      columns={columns}
      data={isPlaceholderData ? [] : buckets}
      loading={isLoading || isPlaceholderData}
      sortFields={[
        { key: 'key', label: definition.label },
        { key: 'count', label: countLabel },
      ]}
      sorting={[{ field: SORT_KEY_BY_FIELD[groupOrder.field], direction: groupOrder.direction }]}
      onSortChange={(conditions: { field: string; direction?: OrderDirection }[]) => onGroupOrderChange(nextGroupOrder(groupOrder, conditions))}
      getRowId={groupRowId}
      pagination={pagination}
      onPaginationChange={onPaginationChange}
      paginationMeta={paginationMeta}
      noResultsText="No results"
      tableKey={undefined}
      expansion={{ expanded, onExpandedChange: setExpanded }}
      renderExpandedRow={renderExpandedRow}
    />
  )

  const { PreviewProvider } = definition
  return PreviewProvider ? <PreviewProvider tableProps={tableProps}>{table}</PreviewProvider> : table
}

export const defineGroupBy = <TWhereInput, TBucket extends TGroupBucket>(definition: TGroupByDefinition<TWhereInput, TBucket>): TGroupByOptionConfig<TWhereInput> => {
  const Table = (props: TGroupedTableProps<TWhereInput>) => <GroupedTable<TWhereInput, TBucket> definition={definition} {...props} />
  Table.displayName = `GroupedTable(${definition.value})`
  return { value: definition.value, label: definition.label, Table }
}
