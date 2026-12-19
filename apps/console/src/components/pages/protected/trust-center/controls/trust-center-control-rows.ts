import { ControlControlStatus, ControlTrustCenterControlVisibility, type UpdateControlInput } from '@repo/codegen/src/schema'
import { type TLinkedSourceControl, type TLinkMapping, type TPublicRepresentationControl, type TTrustCenterControlLink, type TTrustCenterControlNode } from '@/lib/graphql-hooks/trust-center-control'
import { CUSTOM_TRUST_CENTER_FRAMEWORK, excludeTrustCenterControls } from '@/constants/system-standards'
import { htmlToText } from '@/lib/html/html-to-text'
import { compareNatural } from '@/lib/sort'

export const UNCATEGORIZED = 'Uncategorized'

export type TMapping = { refCode: string; framework?: string; control?: { id: string; isSubcontrol: boolean } }

type TRowSource = TLinkedSourceControl & { publicRepresentation: string | null }

export type TTrustCenterControlRow = {
  key: string
  isCatalog: boolean
  trustCenterControlId?: string
  mapping?: TLinkMapping
  source?: TRowSource
  refCode: string
  title: string
  description: string
  category: string
  mappings: TMapping[]
  isPublished: boolean
  isRecommended: boolean
  hasRefCodeConflict: boolean
}

export type TControlGroup = { category: string; rows: TTrustCenterControlRow[] }

type TFrameworkRef = { id: string; refCode: string; referenceFramework: string | null; isSubcontrol: boolean }

const toFrameworkMappings = (controls?: TFrameworkRef[] | null): TMapping[] => {
  const byKey = new Map<string, TMapping>()
  excludeTrustCenterControls(controls).forEach(({ id, refCode, referenceFramework, isSubcontrol }) => {
    if (referenceFramework && referenceFramework !== 'CUSTOM') byKey.set(`${referenceFramework}:${refCode}`, { refCode, framework: referenceFramework, control: { id, isSubcontrol } })
  })
  return [...byKey.values()].sort((a, b) => compareNatural(a.framework ?? '', b.framework ?? '') || compareNatural(a.refCode, b.refCode))
}

const MAPPING_TAG_SEPARATOR = ' · '

const toMappingTag = ({ framework, refCode }: TMapping): string => (framework ? `${framework}${MAPPING_TAG_SEPARATOR}${refCode}` : refCode)

const fromMappingTag = (tag: string): TMapping => {
  const separatorIndex = tag.indexOf(MAPPING_TAG_SEPARATOR)
  if (separatorIndex <= 0) return { refCode: tag }
  return { framework: tag.slice(0, separatorIndex), refCode: tag.slice(separatorIndex + MAPPING_TAG_SEPARATOR.length) }
}

const toTagMappings = (tags: string[] | null): TMapping[] => [...new Set(tags)].map(fromMappingTag)

type TMappingSource = Pick<TPublicRepresentationControl, 'id' | 'refCode' | 'referenceFramework' | 'relatedControls'>

export const getSourceMappings = (source: TMappingSource): TMapping[] => toFrameworkMappings([{ ...source, isSubcontrol: false }, ...(source.relatedControls ?? [])])

export const toTagsInput = (mappings: TMapping[]): Pick<UpdateControlInput, 'tags' | 'clearTags'> => (mappings.length > 0 ? { tags: [...new Set(mappings.map(toMappingTag))] } : { clearTags: true })

export const hasPublicText = <T extends { publicRepresentation: string | null }>(control?: T | null): control is T & { publicRepresentation: string } =>
  !!htmlToText(control?.publicRepresentation ?? '').trim()

const toBaseRow = (control: TTrustCenterControlNode) => ({
  trustCenterControlId: control.id,
  refCode: control.refCode,
  title: control.title ?? '',
  description: htmlToText(control.description ?? ''),
  category: control.category || UNCATEGORIZED,
  hasRefCodeConflict: false,
  isPublished: control.trustCenterVisibility === ControlTrustCenterControlVisibility.PUBLICLY_VISIBLE,
})

const toCatalogRow = (control: TTrustCenterControlNode): TTrustCenterControlRow => {
  const mappings = toFrameworkMappings(control.relatedControls)
  return {
    ...toBaseRow(control),
    key: control.id,
    isCatalog: true,
    mappings: mappings.length > 0 ? mappings : toTagMappings(control.tags),
    isRecommended: !!control.relatedControls?.some((related) => related.status === ControlControlStatus.APPROVED),
  }
}

const toCustomRow = (control: TTrustCenterControlNode, link?: TTrustCenterControlLink, sourceDetails?: TPublicRepresentationControl): TTrustCenterControlRow => ({
  ...toBaseRow(control),
  key: link?.source.id ?? control.id,
  mapping: link?.mapping,
  isCatalog: false,
  mappings: link ? getSourceMappings(link.source) : toTagMappings(control.tags),
  isRecommended: false,
  source: link && { ...link.source, publicRepresentation: hasPublicText(sourceDetails) ? sourceDetails.publicRepresentation : null },
})

const toTrustCenterRefCode = (sourceRefCode: string): string => `${CUSTOM_TRUST_CENTER_FRAMEWORK}-${sourceRefCode}`

const toSourceRow = (source: TPublicRepresentationControl, hasRefCodeConflict: boolean): TTrustCenterControlRow => ({
  key: source.id,
  isCatalog: false,
  hasRefCodeConflict,
  source,
  refCode: toTrustCenterRefCode(source.refCode),
  title: source.title ?? '',
  description: htmlToText(source.publicRepresentation ?? ''),
  category: source.category || UNCATEGORIZED,
  mappings: getSourceMappings(source),
  isPublished: false,
  isRecommended: false,
})

type TBuildRowsArgs = {
  catalog: TTrustCenterControlNode[]
  custom: TTrustCenterControlNode[]
  sources: TPublicRepresentationControl[]
  links: TTrustCenterControlLink[]
}

export const buildTrustCenterControlRows = ({ catalog, custom, sources, links }: TBuildRowsArgs) => {
  const linkByTrustCenterId = new Map<string, TTrustCenterControlLink>()
  const linkedSourceIds = new Set<string>()
  links.forEach((link) => {
    const { source, trustCenterControl } = link
    if (linkByTrustCenterId.has(trustCenterControl.id) || linkedSourceIds.has(source.id)) return
    linkByTrustCenterId.set(trustCenterControl.id, link)
    linkedSourceIds.add(source.id)
  })
  const sourceDetailsById = new Map(sources.map((source) => [source.id, source]))

  const customRows = custom.map((control) => {
    const link = linkByTrustCenterId.get(control.id)
    return toCustomRow(control, link, link && sourceDetailsById.get(link.source.id))
  })

  const usedRefCodes = new Set(custom.map(({ refCode }) => refCode))
  const unpublishedSources = sources
    .filter((source) => !linkedSourceIds.has(source.id) && hasPublicText(source))
    .map((source) => {
      const refCode = toTrustCenterRefCode(source.refCode)
      const hasRefCodeConflict = usedRefCodes.has(refCode)
      usedRefCodes.add(refCode)
      return toSourceRow(source, hasRefCodeConflict)
    })

  return { catalogRows: catalog.map(toCatalogRow), customRows: [...customRows, ...unpublishedSources], linkedSourceIds: [...linkedSourceIds] }
}

export const groupRowsByCategory = (rows: TTrustCenterControlRow[]): TControlGroup[] => {
  const groups = new Map<string, TTrustCenterControlRow[]>()
  const ordered = [...rows].sort((a, b) => compareNatural(a.refCode, b.refCode))
  ordered.forEach((row) => {
    const group = groups.get(row.category)
    if (group) group.push(row)
    else groups.set(row.category, [row])
  })
  return [...groups].map(([category, categoryRows]) => ({ category, rows: categoryRows }))
}

export const matchesSearch = (row: TTrustCenterControlRow, search: string): boolean => {
  const term = search.trim().toLowerCase()
  if (!term) return true
  const fields = [row.refCode, row.title, row.category, row.description, row.source?.refCode, row.source?.title, ...row.mappings.map((mapping) => mapping.refCode)]
  return fields.some((field) => field?.toLowerCase().includes(term))
}

export const rowLabel = (row: TTrustCenterControlRow): string => row.title || row.description || row.refCode

export const sourceLabel = ({ refCode, title }: { refCode: string; title?: string | null }): string => [refCode, title].filter(Boolean).join(' · ')
