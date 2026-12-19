'use client'

import React, { useCallback, useMemo, useState } from 'react'
import { SearchIcon } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { DataTable } from '@theopenlane/ui/data-table'
import { Input } from '@theopenlane/ui/input'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { type VisibilityState } from '@theopenlane/ui/table-types'
import { DirectoryAccountDirectoryAccountStatus, DirectoryAccountDirectoryAccountType } from '@repo/codegen/src/schema'
import ColumnVisibilityMenu, { getInitialVisibility } from '@/components/shared/column-visibility-menu/column-visibility-menu'
import { createSelectColumn } from '@/components/shared/crud-base/columns/select-column'
import { getMappedColumns } from '@/components/shared/crud-base/columns/get-mapped-columns'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { enumToOptions, enumValuesToOptions } from '@/components/shared/enum-mapper/common-enum'
import { LinearBar } from '@/components/shared/linear-bar/linear-bar'
import { TableEmptyState } from '@/components/shared/table-empty-state/table-empty-state'
import { TableEmptyStateProvider } from '@/components/shared/table-empty-state/table-empty-state-provider'
import { pluralizeWithCount } from '@/utils/strings'
import { type TAccessReviewRow } from './access-review-accounts'
import { ACCESS_DECISIONS, isDecided, type TAccessDecision } from './access-review-decisions'
import { DECISION_META } from './access-decision-meta'
import { buildAccountColumns } from './accounts-columns'
import { DecisionFilter, type TFilterGroup } from './decision-filter'
import { DecisionNoteForm } from './decision-note-form'
import { type TAccessReviewDraft } from './use-access-review-draft'
import { useLocalPages } from './use-local-pages'

type TAccountsStepProps = {
  rows: TAccessReviewRow[]
  inactiveCount: number
  decidedCount: number
  isLoading: boolean
  canEdit: boolean
  withPersonnel: boolean
  draft: Pick<TAccessReviewDraft, 'openNote' | 'decide' | 'clearDecision' | 'startNote' | 'setNote' | 'commitNote' | 'cancelNote' | 'includeInactive' | 'setIncludeInactive'>
}

const UNDECIDED = 'UNDECIDED'
const FLAGGED = 'FLAGGED'

type TRowFilterGroup = TFilterGroup<string> & { valueOf: (row: TAccessReviewRow) => string }

const STATUS_FILTER_GROUP: TRowFilterGroup = {
  label: 'Status',
  options: enumValuesToOptions(Object.values(DirectoryAccountDirectoryAccountStatus).filter((status) => status !== DirectoryAccountDirectoryAccountStatus.DELETED)),
  valueOf: ({ account }) => account.status,
}

const STATUS_FILTER_VALUES = new Set(STATUS_FILTER_GROUP.options.map(({ value }) => value))

const BASE_FILTER_GROUPS: TRowFilterGroup[] = [
  {
    label: 'Decision',
    options: [{ value: UNDECIDED, label: 'Needs a decision' }, ...ACCESS_DECISIONS.map((value) => ({ value, label: DECISION_META[value].label }))],
    valueOf: ({ decision }) => (isDecided(decision) ? decision.decision : UNDECIDED),
  },
  { label: 'Account', options: [{ value: FLAGGED, label: 'Flagged only' }], valueOf: ({ flags }) => (flags.length > 0 ? FLAGGED : '') },
  { label: 'Type', options: enumToOptions(DirectoryAccountDirectoryAccountType), valueOf: ({ account }) => account.accountType ?? '' },
]

const SCOPED_FILTER_GROUPS = { activeOnly: BASE_FILTER_GROUPS, all: [...BASE_FILTER_GROUPS, STATUS_FILTER_GROUP] }

const activeFilterGroups = (groups: TRowFilterGroup[], filters: string[]) =>
  groups.flatMap(({ options, valueOf }) => {
    const values = new Set(options.flatMap(({ value }) => (filters.includes(value) ? [value] : [])))
    return values.size > 0 ? [{ values, valueOf }] : []
  })

const matchesSearch = ({ name, email, groups }: TAccessReviewRow, term: string) => [name, email ?? '', ...groups].some((text) => text.toLowerCase().includes(term))

export const AccountsStep: React.FC<TAccountsStepProps> = ({ rows, inactiveCount, decidedCount, isLoading, canEdit, withPersonnel, draft }) => {
  const { openNote, decide, clearDecision, startNote, setNote, commitNote, cancelNote, includeInactive, setIncludeInactive } = draft
  const openRowId = openNote?.rowId ?? null
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<string[]>([])
  const [selected, setSelected] = useState<{ id: string }[]>([])
  const [isBulkChangeOpen, setIsBulkChangeOpen] = useState(false)
  const [bulkNotes, setBulkNotes] = useState('')
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => getInitialVisibility(TableKeyEnum.ACCESS_REVIEW_ACCOUNTS, { active: false }))

  const filterGroups = includeInactive ? SCOPED_FILTER_GROUPS.all : SCOPED_FILTER_GROUPS.activeOnly
  const visibleRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    const active = activeFilterGroups(filterGroups, filters)
    return rows.filter((row) => row.id === openRowId || (active.every(({ values, valueOf }) => values.has(valueOf(row))) && (!term || matchesSearch(row, term))))
  }, [rows, filterGroups, filters, search, openRowId])
  const { pageRows, pagination, setPagination, resetPage, paginationMeta } = useLocalPages(visibleRows)

  const onDecide = useCallback(
    (row: TAccessReviewRow, decision: TAccessDecision) => {
      if (decision === 'CHANGE') startNote(row, 'CHANGE')
      else if (row.decision?.decision === decision && openRowId !== row.id) clearDecision(row)
      else decide([row], decision)
    },
    [decide, clearDecision, startNote, openRowId],
  )

  const onToggleNotes = useCallback(
    (row: TAccessReviewRow) => {
      if (openRowId === row.id) commitNote()
      else if (row.decision) startNote(row, row.decision.decision)
    },
    [commitNote, startNote, openRowId],
  )

  const accountColumns = useMemo(() => buildAccountColumns(canEdit ? { onDecide, onToggleNotes } : null, withPersonnel), [canEdit, withPersonnel, onDecide, onToggleNotes])
  const columns = useMemo(() => (canEdit ? [createSelectColumn<TAccessReviewRow>(selected, setSelected), ...accountColumns] : accountColumns), [canEdit, selected, accountColumns])

  const selectedRows = useMemo(() => {
    const selectedIds = new Set(selected.map(({ id }) => id))
    return rows.filter(({ id }) => selectedIds.has(id))
  }, [rows, selected])

  const hiddenSelectedCount = useMemo(() => {
    const visibleIds = new Set(visibleRows.map(({ id }) => id))
    return selectedRows.filter(({ id }) => !visibleIds.has(id)).length
  }, [selectedRows, visibleRows])

  const clearSelection = () => {
    setSelected([])
    setIsBulkChangeOpen(false)
    setBulkNotes('')
  }

  const decideSelected = (decision: TAccessDecision, notes?: string) => {
    decide(selectedRows, decision, notes)
    clearSelection()
  }

  return (
    <TableEmptyStateProvider noun="account" searchTerm={search} onSearchChange={setSearch} extraFilterCount={filters.length} onClearExtraFilters={() => setFilters([])}>
      <section className="flex flex-col gap-3" aria-labelledby="access-review-accounts">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="access-review-accounts" className="text-lg font-semibold">
            Accounts
          </h2>
          {rows.length > 0 && (
            <div className="flex items-center gap-3">
              <LinearBar value={decidedCount / rows.length} label="Accounts decided" className="w-40" />
              <span className="text-sm text-muted-foreground" role="status">
                {decidedCount} of {rows.length} decided
              </span>
            </div>
          )}
        </div>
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
          <div className="flex items-center gap-2">
            <ColumnVisibilityMenu
              mappedColumns={getMappedColumns(accountColumns)}
              columnVisibility={columnVisibility}
              setColumnVisibility={setColumnVisibility}
              storageKey={TableKeyEnum.ACCESS_REVIEW_ACCOUNTS}
            />
            <DecisionFilter
              groups={filterGroups}
              toggle={{
                label: 'Active',
                optionLabel: 'Active accounts only',
                checked: !includeInactive,
                disabled: !canEdit,
                onCheckedChange: (checked) => {
                  setIncludeInactive(!checked)
                  if (checked) setFilters((current) => current.filter((value) => !STATUS_FILTER_VALUES.has(value)))
                  setSelected([])
                  resetPage()
                },
              }}
              selected={filters}
              onChange={(next) => {
                setFilters(next)
                resetPage()
              }}
            />
          </div>
        </div>
        <DataTable
          columns={columns}
          data={pageRows}
          loading={isLoading}
          tableKey={TableKeyEnum.ACCESS_REVIEW_ACCOUNTS}
          getRowId={(row) => row.id}
          columnVisibility={columnVisibility}
          setColumnVisibility={setColumnVisibility}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationMeta={paginationMeta}
          noDataMarkup={
            <TableEmptyState
              fallback={
                inactiveCount > 0 && !includeInactive
                  ? `All ${pluralizeWithCount(inactiveCount, 'account')} in this directory are inactive. Turn off “Active accounts only” in Filter to review them.`
                  : 'This directory has no accounts to review.'
              }
            />
          }
          expansion={{ expanded: openRowId ? { [openRowId]: true } : {}, onExpandedChange: commitNote }}
          renderExpandedRow={({ original }) =>
            openNote?.rowId === original.id && (
              <DecisionNoteForm
                key={`${original.id}:${openNote.decision}`}
                subject={original.name}
                decision={openNote.decision}
                notes={openNote.notes}
                onNotesChange={setNote}
                onCancel={cancelNote}
                onSave={commitNote}
              />
            )
          }
        />
        {selectedRows.length > 0 && (
          <div className="sticky bottom-4 z-10 rounded-md border bg-card shadow-md" role="region" aria-label="Decide selected accounts">
            <div className="flex flex-wrap items-center gap-2 p-3 pr-12">
              <span className="text-sm">
                {pluralizeWithCount(selectedRows.length, 'account')} selected
                {hiddenSelectedCount > 0 && `, ${hiddenSelectedCount} hidden by search or filters`}
              </span>
              {selectedRows.length < visibleRows.length && (
                <Button type="button" variant="link" onClick={() => setSelected(visibleRows.map(({ id }) => ({ id })))}>
                  Select all {visibleRows.length}
                </Button>
              )}
              <div className="ml-auto flex flex-wrap items-center gap-2">
                {ACCESS_DECISIONS.map((decision) => {
                  const { label, icon: Icon } = DECISION_META[decision]
                  return (
                    <Button
                      key={decision}
                      type="button"
                      variant="secondary"
                      icon={<Icon size={16} />}
                      iconPosition="left"
                      className="h-8 px-2"
                      onClick={() => (decision === 'CHANGE' ? setIsBulkChangeOpen(true) : decideSelected(decision))}
                    >
                      {label}
                    </Button>
                  )
                })}
                <CancelButton title="Clear" onClick={clearSelection} />
              </div>
            </div>
            {isBulkChangeOpen && (
              <div className="border-t">
                <DecisionNoteForm
                  subject={pluralizeWithCount(selectedRows.length, 'account')}
                  decision="CHANGE"
                  notes={bulkNotes}
                  onNotesChange={setBulkNotes}
                  onCancel={() => setIsBulkChangeOpen(false)}
                  onSave={() => decideSelected('CHANGE', bulkNotes.trim())}
                />
              </div>
            )}
          </div>
        )}
      </section>
    </TableEmptyStateProvider>
  )
}
