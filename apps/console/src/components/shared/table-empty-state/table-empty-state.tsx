import React, { useEffect, useState } from 'react'
import { useIsFetching } from '@tanstack/react-query'
import { SearchX, X } from 'lucide-react'
import { Button } from '@repo/ui/button'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { pluralizeWithCount } from '@/utils/strings'
import { useTableEmptyState } from './table-empty-state-provider'

type TTableEmptyStateProps = {
  fallback?: string
}

const GENERIC_EMPTY_TEXT = 'No results'
const CLEAR_SETTLE_MS = 500

const getClearLabel = (hasSearch: boolean, hasFilters: boolean): string => {
  if (hasSearch && hasFilters) return 'Clear search and filters'
  return hasSearch ? 'Clear search' : 'Clear filters'
}

const getHiddenReason = (searchTerm: string, filterCount: number): string => {
  if (searchTerm && filterCount > 0) return `Your search for “${searchTerm}” and ${pluralizeWithCount(filterCount, 'filter')} are`
  if (searchTerm) return `Your search for “${searchTerm}” is`
  return `${pluralizeWithCount(filterCount, 'active filter')} ${filterCount === 1 ? 'is' : 'are'}`
}

export const TableEmptyState = ({ fallback = GENERIC_EMPTY_TEXT }: TTableEmptyStateProps) => {
  const emptyState = useTableEmptyState()
  const hasSearch = !!emptyState?.searchTerm
  const hasFilters = !!emptyState && emptyState.filterCount > 0

  const isNarrowed = hasSearch || hasFilters
  const [wasNarrowed, setWasNarrowed] = useState(isNarrowed)
  const [isSettling, setIsSettling] = useState(false)
  if (isNarrowed !== wasNarrowed) {
    setWasNarrowed(isNarrowed)
    setIsSettling(!isNarrowed)
  }

  const isFetching = useIsFetching() > 0

  useEffect(() => {
    if (!isSettling || isFetching) return
    const timer = setTimeout(() => setIsSettling(false), CLEAR_SETTLE_MS)
    return () => clearTimeout(timer)
  }, [isSettling, isFetching])

  if (isSettling) {
    return (
      <div className="flex flex-col gap-5 p-5" aria-busy="true">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} height={10} />
        ))}
      </div>
    )
  }

  if (!emptyState || !isNarrowed) {
    return <div className="flex items-center justify-center w-full h-full p-5">{fallback}</div>
  }

  const { noun, pluralNoun, searchTerm, filterCount, clearAll } = emptyState

  return (
    <div className="flex flex-col items-center justify-center gap-3 px-5 py-10 text-center whitespace-normal">
      <div className="flex size-9 items-center justify-center rounded-md border bg-muted">
        <SearchX size={18} className="text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="space-y-1" role="status">
        <p className="text-sm font-medium">No {pluralNoun} match</p>
        <p className="max-w-xl break-words text-sm text-muted-foreground">
          {getHiddenReason(searchTerm, filterCount)} hiding every {noun}.
        </p>
      </div>
      <Button type="button" variant="secondary" icon={<X size={16} />} iconPosition="left" onClick={clearAll}>
        {getClearLabel(hasSearch, hasFilters)}
      </Button>
    </div>
  )
}
