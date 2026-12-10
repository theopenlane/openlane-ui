import React, { createContext, use, useCallback, useMemo, useRef, useState } from 'react'
import { pluralize } from '@/utils/strings'

type TTableEmptyStateContext = {
  noun: string
  pluralNoun: string
  searchTerm: string
  filterCount: number
  clearAll: () => void
}

type TTableFilterReporter = {
  reportFilterCount: (count: number) => void
  registerClearFilters: (clearFilters: () => void) => void
}

type TTableEmptyStateProviderProps = {
  noun: string
  pluralNoun?: string
  searchTerm?: string
  onSearchChange?: (value: string) => void
  extraFilterCount?: number
  onClearExtraFilters?: () => void
  children: React.ReactNode
}

const TableEmptyStateContext = createContext<TTableEmptyStateContext | null>(null)
const TableFilterReporterContext = createContext<TTableFilterReporter | null>(null)

export const useTableEmptyState = () => use(TableEmptyStateContext)
export const useTableFilterReporter = () => use(TableFilterReporterContext)

export const TableEmptyStateProvider = ({ noun, pluralNoun, searchTerm = '', onSearchChange, extraFilterCount = 0, onClearExtraFilters, children }: TTableEmptyStateProviderProps) => {
  const [reportedFilterCount, setReportedFilterCount] = useState(0)
  const clearFiltersRef = useRef<(() => void) | null>(null)

  const registerClearFilters = useCallback((clearFilters: () => void) => {
    clearFiltersRef.current = clearFilters
  }, [])

  const reporter = useMemo<TTableFilterReporter>(() => ({ reportFilterCount: setReportedFilterCount, registerClearFilters }), [registerClearFilters])

  const clearAll = useCallback(() => {
    onSearchChange?.('')
    clearFiltersRef.current?.()
    onClearExtraFilters?.()
  }, [onSearchChange, onClearExtraFilters])

  const value = useMemo<TTableEmptyStateContext>(
    () => ({
      noun,
      pluralNoun: pluralNoun ?? pluralize(0, noun),
      searchTerm: searchTerm.trim(),
      filterCount: reportedFilterCount + extraFilterCount,
      clearAll,
    }),
    [noun, pluralNoun, searchTerm, reportedFilterCount, extraFilterCount, clearAll],
  )

  return (
    <TableFilterReporterContext value={reporter}>
      <TableEmptyStateContext value={value}>{children}</TableEmptyStateContext>
    </TableFilterReporterContext>
  )
}
