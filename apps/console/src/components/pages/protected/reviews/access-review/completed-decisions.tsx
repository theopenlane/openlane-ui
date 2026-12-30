'use client'

import React, { useMemo, useState } from 'react'
import { SearchIcon } from 'lucide-react'
import { DataTable, TruncatedCell } from '@theopenlane/ui/data-table'
import { Input } from '@theopenlane/ui/input'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { type ColumnDef } from '@theopenlane/ui/table-types'
import { EmptyValue } from '@/components/shared/empty-value/empty-value'
import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { compareNatural } from '@/lib/sort'
import { ACCESS_DECISIONS, type TAccessDecision, type TAccessDecisionEntry, type TAccessDecisions } from './access-review-decisions'
import { DECISION_META, DecisionLabel } from './access-decision-meta'
import { CheckboxFilterMenu, type TFilterGroup } from '@/components/shared/filter-components/checkbox-filter-menu'
import { useLocalPages } from './use-local-pages'

type TDecisionRow = TAccessDecisionEntry & { id: string; account: string }

const FILTER_GROUPS: TFilterGroup<TAccessDecision>[] = [{ label: 'Decision', options: ACCESS_DECISIONS.map((value) => ({ value, label: DECISION_META[value].label })) }]

const columns: ColumnDef<TDecisionRow>[] = [
  {
    accessorKey: 'account',
    header: 'Account',
    size: 280,
    cell: ({ row: { original } }) => (
      <div className="min-w-0">
        <TruncatedCell portal>{original.account}</TruncatedCell>
        {original.account !== original.id && <p className="truncate text-xs text-muted-foreground">{original.id}</p>}
      </div>
    ),
  },
  { accessorKey: 'decision', header: 'Decision', size: 120, cell: ({ row }) => <DecisionLabel decision={row.original.decision} /> },
  { accessorKey: 'notes', header: 'Notes', size: 320, cell: ({ row }) => (row.original.notes ? <TruncatedCell portal>{row.original.notes}</TruncatedCell> : <EmptyValue />) },
]

export const CompletedDecisions: React.FC<{ decisions: TAccessDecisions }> = ({ decisions }) => {
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<TAccessDecision[]>([])

  const rows = useMemo<TDecisionRow[]>(
    () =>
      Object.entries(decisions)
        .map(([key, entry]) => ({ ...entry, id: key, account: entry.name || key }))
        .sort((a, b) => compareNatural(a.account, b.account)),
    [decisions],
  )
  const visibleRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return rows.filter((row) => (filters.length === 0 || filters.includes(row.decision)) && (!term || [row.account, row.id, row.notes].some((text) => text.toLowerCase().includes(term))))
  }, [rows, filters, search])
  const { pageRows, pagination, setPagination, resetPage, paginationMeta } = useLocalPages(visibleRows)

  return (
    <TableEmptyStateProvider noun="account" searchTerm={search} onSearchChange={setSearch} extraFilterCount={filters.length} onClearExtraFilters={() => setFilters([])}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Input
          icon={<SearchIcon size={16} />}
          iconPosition="left"
          placeholder="Search accounts"
          aria-label="Search accounts"
          value={search}
          onChange={(event) => {
            setSearch(event.currentTarget.value)
            resetPage()
          }}
          variant="searchTable"
        />
        <CheckboxFilterMenu
          groups={FILTER_GROUPS}
          selected={filters}
          onChange={(next) => {
            setFilters(next)
            resetPage()
          }}
        />
      </div>
      <DataTable
        columns={columns}
        data={pageRows}
        tableKey={TableKeyEnum.ACCESS_REVIEW_DECISIONS}
        getRowId={(row) => row.id}
        pagination={pagination}
        onPaginationChange={setPagination}
        paginationMeta={paginationMeta}
        noDataMarkup={<TableEmptyState fallback="No decisions were recorded." />}
      />
    </TableEmptyStateProvider>
  )
}
