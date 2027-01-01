import { useDeferredValue, useMemo } from 'react'
import { type ControlReportCategoryItem } from '@/lib/graphql-hooks/control'
import { normalizeReportSearch, searchReport } from './report-search'

const NO_CATEGORIES: ControlReportCategoryItem[] = []

export const useReportSearch = (categories: ControlReportCategoryItem[] = NO_CATEGORIES, searchTerm: string) => {
  const appliedSearchTerm = useDeferredValue(normalizeReportSearch(searchTerm))
  const result = useMemo(() => searchReport(categories, appliedSearchTerm), [categories, appliedSearchTerm])

  return { ...result, appliedSearchTerm }
}
