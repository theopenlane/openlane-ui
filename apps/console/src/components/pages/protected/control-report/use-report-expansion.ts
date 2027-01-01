import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type ControlWhereInput } from '@repo/codegen/src/schema'
import { type ControlReportCategoryItem, type ControlReportItem } from '@/lib/graphql-hooks/control'
import { type ReportSection } from './report-search'

type UseReportExpansionArgs = {
  categories?: ControlReportCategoryItem[]
  scope?: ControlWhereInput
  sections: ReportSection[]
  searchTerm: string
  controlsExpandedBySearch: Record<string, boolean>
}

type SearchExpansion = {
  scope?: ControlWhereInput
  searchTerm: string
  categories: Record<string, boolean>
  controls: Record<string, boolean>
}

const toRecord = (keys: string[], value: boolean): Record<string, boolean> => Object.fromEntries(keys.map((key) => [key, value]))

export const useReportExpansion = ({ categories, scope, sections, searchTerm, controlsExpandedBySearch }: UseReportExpansionArgs) => {
  const [browsingCategories, setBrowsingCategories] = useState<string[]>([])
  const [browsingControls, setBrowsingControls] = useState<Record<string, boolean>>({})
  const [searchExpansion, setSearchExpansion] = useState<SearchExpansion>({ searchTerm: '', categories: {}, controls: {} })
  const userTouchedExpansionRef = useRef(false)
  const expansionScopeRef = useRef<ControlWhereInput | undefined>(undefined)

  const isSearching = searchTerm !== ''

  useEffect(() => {
    if (!categories) return
    const names = categories.map((item) => item.category)

    if (expansionScopeRef.current !== scope) {
      expansionScopeRef.current = scope
      userTouchedExpansionRef.current = false
      setBrowsingControls({})
      setBrowsingCategories(names)
      return
    }

    if (userTouchedExpansionRef.current) return
    setBrowsingCategories((prev) => {
      const unseen = names.filter((name) => !prev.includes(name))
      return unseen.length === 0 ? prev : [...prev, ...unseen]
    })
  }, [categories, scope])

  const searchOverrides = searchExpansion.scope === scope && searchExpansion.searchTerm === searchTerm ? searchExpansion : undefined

  const expandedItems = useMemo(
    () => (isSearching ? sections.map(({ category }) => category).filter((category) => searchOverrides?.categories[category] ?? true) : browsingCategories),
    [isSearching, sections, searchOverrides, browsingCategories],
  )

  const expandedControls = useMemo(
    () => (isSearching ? { ...controlsExpandedBySearch, ...searchOverrides?.controls } : browsingControls),
    [isSearching, controlsExpandedBySearch, searchOverrides, browsingControls],
  )

  const overrideSearchExpansion = useCallback(
    (kind: 'categories' | 'controls', keys: string[], isExpanded: boolean) => {
      setSearchExpansion((prev) => {
        const base = prev.scope === scope && prev.searchTerm === searchTerm ? prev : { scope, searchTerm, categories: {}, controls: {} }
        return { ...base, [kind]: { ...base[kind], ...toRecord(keys, isExpanded) } }
      })
    },
    [scope, searchTerm],
  )

  const setControlsExpanded = useCallback(
    (ids: string[], isExpanded: boolean) => {
      if (isSearching) overrideSearchExpansion('controls', ids, isExpanded)
      else setBrowsingControls((prev) => ({ ...prev, ...toRecord(ids, isExpanded) }))
    },
    [isSearching, overrideSearchExpansion],
  )

  const setControlExpanded = useCallback((id: string, isExpanded: boolean) => setControlsExpanded([id], isExpanded), [setControlsExpanded])

  const toggleCategoryOpen = useCallback(
    (category: string) => {
      if (isSearching) {
        overrideSearchExpansion('categories', [category], !expandedItems.includes(category))
        return
      }
      userTouchedExpansionRef.current = true
      setBrowsingCategories((prev) => (prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]))
    },
    [isSearching, overrideSearchExpansion, expandedItems],
  )

  const allExpanded = sections.length > 0 && sections.every(({ category }) => expandedItems.includes(category))

  const toggleAll = () => {
    const names = sections.map(({ category }) => category)
    if (isSearching) {
      overrideSearchExpansion('categories', names, !allExpanded)
      return
    }
    userTouchedExpansionRef.current = allExpanded
    setBrowsingCategories(allExpanded ? [] : names)
  }

  const toggleCategorySubcontrols = useCallback(
    (categoryControls: ControlReportItem[]) => {
      const ids = categoryControls.filter((control) => (control.subcontrols?.length ?? 0) > 0).map(({ id }) => id)
      setControlsExpanded(ids, !ids.every((id) => expandedControls[id]))
    },
    [setControlsExpanded, expandedControls],
  )

  return { expandedItems, expandedControls, allExpanded, setControlExpanded, toggleCategoryOpen, toggleAll, toggleCategorySubcontrols }
}
