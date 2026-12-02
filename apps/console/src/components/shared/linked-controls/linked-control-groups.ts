import {
  type ControlControlStatus,
  type ControlImplementationReferenceFieldsFragment,
  type LinkedControlFieldsFragment,
  type LinkedSubcontrolFieldsFragment,
  type SubcontrolControlStatus,
} from '@repo/codegen/src/schema'
import { getNodes, type Connection } from '@/lib/graphql-hooks/connection'
import { CUSTOM_STANDARD_FILTER_VALUE } from '@/components/shared/table-filter/custom-standard-filter'
import { compareNatural } from '@/lib/sort'
import { getControlImplementationTitle } from '@/utils/control-implementation'
import { getHrefForObjectType } from '@/utils/getHrefForObjectType'

export type TOtherImplementations = {
  totalCount: number
  items: { id: string; title: string }[]
}

export type TLinkedControlRow = {
  id: string
  refCode: string
  title?: string | null
  status?: ControlControlStatus | SubcontrolControlStatus | null
  href?: string
  isSubcontrol: boolean
  unlinkedReason?: string
  others?: TOtherImplementations
}

export type TFrameworkGroup = {
  framework: string
  rows: TLinkedControlRow[]
}

type TCountedConnection<T> = Pick<Connection<T>, 'edges'> & { totalCount: number }

type TImplementationsConnection = TCountedConnection<ControlImplementationReferenceFieldsFragment>

type TLinkedControlNode = LinkedControlFieldsFragment & { controlImplementations?: TImplementationsConnection }

type TLinkedSubcontrolNode = LinkedSubcontrolFieldsFragment & { controlImplementations?: TImplementationsConnection }

export type TLinkedControlsSource = {
  controls: TCountedConnection<TLinkedControlNode>
  subcontrols: TCountedConnection<TLinkedSubcontrolNode>
  archivedControls: TCountedConnection<{ id: string }>
  archivedSubcontrols: { totalCount: number }
}

const NOT_LINKED_REASON = 'Not linked directly. Only its subcontrols are linked.'
const ARCHIVED_HIDDEN_REASON = 'Archived and hidden. Turn on Show archived to see it.'

type TControlEntry = {
  framework: string
  row: TLinkedControlRow
  subcontrols: TLinkedControlRow[]
}

const toOthers = (connection?: TImplementationsConnection): TOtherImplementations | undefined =>
  connection && {
    totalCount: connection.totalCount,
    items: getNodes(connection).map((node) => ({ id: node.id, title: getControlImplementationTitle(node) })),
  }

export const buildFrameworkGroups = ({ controls, subcontrols, archivedControls }: Pick<TLinkedControlsSource, 'controls' | 'subcontrols' | 'archivedControls'>): TFrameworkGroup[] => {
  const entries = new Map<string, TControlEntry>()
  const hiddenArchivedIds = new Set(getNodes(archivedControls).map(({ id }) => id))

  getNodes(controls).forEach(({ id, refCode, title, status, referenceFramework, controlImplementations }) => {
    entries.set(id, {
      framework: referenceFramework ?? '',
      row: { id, refCode, title, status, href: getHrefForObjectType('controls', { id }), isSubcontrol: false, others: toOthers(controlImplementations) },
      subcontrols: [],
    })
  })

  getNodes(subcontrols).forEach(({ id, refCode, title, status, control, controlImplementations }) => {
    const entry = entries.get(control.id) ?? {
      framework: control.referenceFramework ?? '',
      row: {
        id: control.id,
        refCode: control.refCode,
        title: control.title,
        status: control.status,
        isSubcontrol: false,
        unlinkedReason: hiddenArchivedIds.has(control.id) ? ARCHIVED_HIDDEN_REASON : NOT_LINKED_REASON,
      },
      subcontrols: [],
    }
    entry.subcontrols.push({
      id,
      refCode,
      title,
      status,
      href: getHrefForObjectType('subcontrols', { id, controlId: control.id }),
      isSubcontrol: true,
      others: toOthers(controlImplementations),
    })
    entries.set(control.id, entry)
  })

  const groups = new Map<string, TLinkedControlRow[]>()
  ;[...entries.values()]
    .sort((a, b) => compareNatural(a.framework || CUSTOM_STANDARD_FILTER_VALUE, b.framework || CUSTOM_STANDARD_FILTER_VALUE) || compareNatural(a.row.refCode, b.row.refCode))
    .forEach(({ framework, row, subcontrols }) => groups.set(framework, [...(groups.get(framework) ?? []), row, ...subcontrols]))

  return [...groups].map(([framework, rows]) => ({ framework, rows }))
}

type TLinkedConnections = {
  controls: TCountedConnection<unknown>
  subcontrols: TCountedConnection<unknown>
}

export const getLinkedControlCounts = ({ controls, subcontrols }: TLinkedConnections): { loaded: number; total: number } => ({
  loaded: getNodes(controls).length + getNodes(subcontrols).length,
  total: controls.totalCount + subcontrols.totalCount,
})

export const hasUnloadedLinkedControls = (source: TLinkedConnections): boolean => {
  const { loaded, total } = getLinkedControlCounts(source)
  return loaded < total
}

export const getArchivedLinkedControlCount = ({ archivedControls, archivedSubcontrols }: Pick<TLinkedControlsSource, 'archivedControls' | 'archivedSubcontrols'>): number =>
  archivedControls.totalCount + archivedSubcontrols.totalCount

export const hasOtherImplementations = (groups: TFrameworkGroup[]): boolean => groups.some(({ rows }) => rows.some(({ others }) => (others?.totalCount ?? 0) > 0))
