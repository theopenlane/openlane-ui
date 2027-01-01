import { type ControlReportCategoryItem, type ControlReportItem, type ControlReportSubcontrolItem } from '@/lib/graphql-hooks/control'
import { htmlToInlineText } from '@/lib/html/html-to-text'

export type ReportSection = ControlReportCategoryItem & { controlsBeforeSearch: ControlReportItem[] }

export type ReportSearchResult = {
  sections: ReportSection[]
  controlsExpandedBySearch: Record<string, boolean>
}

export const normalizeReportSearch = (term: string): string => term.trim().replace(/\s+/g, ' ').toLowerCase()

type SearchableItem = ControlReportItem | ControlReportSubcontrolItem

const searchableTextCache = new WeakMap<SearchableItem, string>()

const getSearchableText = (item: SearchableItem): string => {
  const cached = searchableTextCache.get(item)
  if (cached !== undefined) return cached
  const text = [item.refCode, item.title ?? '', htmlToInlineText(item.description ?? '')].map(normalizeReportSearch).join('\n')
  searchableTextCache.set(item, text)
  return text
}

export const searchReport = (categories: ControlReportCategoryItem[], term: string): ReportSearchResult => {
  const matches = (item: SearchableItem): boolean => term === '' || getSearchableText(item).includes(term)
  const controlsExpandedBySearch: Record<string, boolean> = {}

  const sections = categories.flatMap(({ category, controls }) => {
    const matchingControls = controls.flatMap((control) => {
      if (normalizeReportSearch(control.refCode).includes(term)) return [control]
      const subcontrols = control.subcontrols?.filter(matches) ?? []
      if (subcontrols.length === 0) return matches(control) ? [control] : []
      controlsExpandedBySearch[control.id] = true
      return [{ ...control, subcontrols }]
    })
    return matchingControls.length > 0 ? [{ category, controls: matchingControls, controlsBeforeSearch: controls }] : []
  })

  return { sections, controlsExpandedBySearch }
}
