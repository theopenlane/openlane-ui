import { type TTrustCenterControlRow } from './trust-center-control-rows'

export const TAB = { PUBLISHED: 'published', CATALOG: 'catalog', YOURS: 'your-controls' } as const

export type TControlsTab = (typeof TAB)[keyof typeof TAB]

export const TAB_LABELS: Record<TControlsTab, string> = {
  [TAB.PUBLISHED]: 'Published',
  [TAB.CATALOG]: 'Catalog',
  [TAB.YOURS]: 'Your controls',
}

const FILTER_LABELS = { all: 'All', added: 'Added', 'not-added': 'Not Added', recommended: 'Recommended' } as const

export type TControlsFilter = keyof typeof FILTER_LABELS

const FILTERS_BY_TAB: Record<TControlsTab, TControlsFilter[]> = {
  [TAB.PUBLISHED]: [],
  [TAB.CATALOG]: ['all', 'added', 'not-added', 'recommended'],
  [TAB.YOURS]: ['all', 'added', 'not-added'],
}

type TIsAdded = (row: TTrustCenterControlRow) => boolean

const FILTER_PREDICATES: Record<TControlsFilter, (row: TTrustCenterControlRow, isAdded: TIsAdded) => boolean> = {
  all: () => true,
  added: (row, isAdded) => isAdded(row),
  'not-added': (row, isAdded) => !isAdded(row),
  recommended: (row) => row.isRecommended,
}

export const filterRows = (rows: TTrustCenterControlRow[], filter: TControlsFilter, isAdded: TIsAdded) => rows.filter((row) => FILTER_PREDICATES[filter](row, isAdded))

export const getFilterOptions = (tab: TControlsTab, rows: TTrustCenterControlRow[], isAdded: TIsAdded) =>
  FILTERS_BY_TAB[tab].map((value) => ({ value, label: FILTER_LABELS[value], count: filterRows(rows, value, isAdded).length }))
