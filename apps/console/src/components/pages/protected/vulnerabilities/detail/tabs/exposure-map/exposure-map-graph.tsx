'use client'

import React, { useMemo, useSyncExternalStore } from 'react'
import { Background, Handle, Position, ReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { INTERACTIVE_NODE_STYLE, STATIC_FLOW_HANDLE_CLASS, STATIC_FLOW_PROPS } from '@/components/shared/static-flow/static-flow'
import { cn } from '@theopenlane/ui/lib/utils'
import { type SlaDefinitionsNodeNonNull } from '@/lib/graphql-hooks/sla-definition'
import { getVulnerabilityDueDate } from '@/utils/vulnerability-due-date'
import { formatDate } from '@/utils/date'
import { exposureAssetLabel } from '../../../../exposure/detail/exposure-asset-label'
import { countHiddenAssets, exposureStatusLabel, type TEnvironmentGroup, type TExposureRow } from './exposure-model'
import { pluralizeWithCount } from '@/utils/strings'
import { EnvironmentChip } from './environment-chip'
import ObjectSheetLink from '@/components/shared/object-sheet-link/object-sheet-link'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types'
import { useOpenObjectSheet } from '@/providers/sheet-navigation-provider'
import { ExposureReportCard, type TExposureReportCardProps } from './exposure-report-node'
import { ExposureAssetSuggestion } from './exposure-asset-suggestion'

const NOT_LINKED_LABEL = 'Not linked to an asset'

type TExposureNodeData =
  | { kind: 'environment' | 'source'; title: string; subtitle?: string }
  | { kind: 'owner'; title: string; reportIds: string[] }
  | { kind: 'asset'; title: string; subtitle?: string; assetId: string | null }
  | ({ kind: 'report' } & TExposureReportCardProps)

type TExposureNode = Node<TExposureNodeData, 'exposure'>

const COLUMN_X = { environment: 0, source: 200, report: 400, asset: 720 } as const
const ROW_HEIGHT = 76
const HEADER_OFFSET = 8
const ENVIRONMENT_CHIP_OFFSET = 18

const EXPOSURE_COLUMNS = ['Environment', 'Detected by', 'Report', 'Asset']

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const subscribeReducedMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
const usePrefersReducedMotion = () =>
  useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  )

const ExposureNode = ({ data }: NodeProps<TExposureNode>) => {
  const openObjectSheet = useOpenObjectSheet()
  const assetId = data.kind === 'asset' ? data.assetId : null
  const body =
    data.kind === 'environment' ? (
      <EnvironmentChip environment={data.title} />
    ) : data.kind === 'report' ? (
      <ExposureReportCard {...data} />
    ) : (
      <div className={cn('rounded-md border bg-card px-3 py-2 text-left', data.kind === 'source' ? 'w-[170px]' : 'w-[200px]', data.kind === 'owner' && 'border-dashed bg-transparent')}>
        <div className={cn('truncate text-sm font-medium', data.kind === 'owner' && 'font-mono', assetId && 'nodrag nopan')}>
          {assetId ? <ObjectSheetLink id={assetId} kind={ObjectAssociationNodeEnum.ASSET} label={data.title} onOpenSheet={openObjectSheet} /> : data.title}
        </div>
        {data.kind === 'owner' ? (
          <ExposureAssetSuggestion owner={data.title} reportIds={data.reportIds} className="text-xs" fallback={<div className="truncate text-xs text-muted-foreground">{NOT_LINKED_LABEL}</div>} />
        ) : (
          data.subtitle && <div className="truncate text-xs text-muted-foreground">{data.subtitle}</div>
        )}
      </div>
    )

  return (
    <>
      {data.kind !== 'environment' && <Handle type="target" position={Position.Left} className={STATIC_FLOW_HANDLE_CLASS} isConnectable={false} />}
      {body}
      {data.kind !== 'asset' && data.kind !== 'owner' && <Handle type="source" position={Position.Right} className={STATIC_FLOW_HANDLE_CLASS} isConnectable={false} />}
    </>
  )
}

const NODE_TYPES = { exposure: ExposureNode }

const average = (values: number[]) => values.reduce((total, value) => total + value, 0) / values.length

type TColumnEntry<TMeta> = TMeta & { ys: number[] }

const collect = <TMeta,>(map: Map<string, TColumnEntry<TMeta>>, id: string, y: number, meta: TMeta) => {
  const existing = map.get(id)
  if (existing) existing.ys.push(y)
  else map.set(id, { ...meta, ys: [y] })
}

const placeColumn = <TMeta,>(entries: Map<string, TColumnEntry<TMeta>>, startY: number) =>
  [...entries.entries()]
    .map(([id, entry]) => ({ ...entry, id, count: entry.ys.length, y: average(entry.ys) }))
    .sort((a, b) => a.y - b.y)
    .reduce<(TColumnEntry<TMeta> & { id: string; count: number; y: number })[]>((placed, entry) => {
      const previous = placed[placed.length - 1]
      placed.push({ ...entry, y: Math.max(entry.y, previous ? previous.y + ROW_HEIGHT : startY) })
      return placed
    }, [])

const assetTarget = (environment: string, row: TExposureRow) => {
  if (row.asset) return { nodeId: `asset:${row.asset.id}`, assetId: row.asset.id, assetLabel: exposureAssetLabel(row.asset), isOwner: false }
  const owner = row.report.externalOwnerID?.trim()
  if (owner) return { nodeId: `owner:${environment}:${row.report.source ?? ''}:${owner}`, assetId: null, assetLabel: owner, isOwner: true }
  return { nodeId: `asset:${environment}:unlinked`, assetId: null, assetLabel: exposureAssetLabel(null), isOwner: false }
}

type TGraphModel = { nodes: TExposureNode[]; edges: Edge[]; height: number }

const buildGraph = (groups: TEnvironmentGroup[], slaDefinitions: SlaDefinitionsNodeNonNull[], animate: boolean): TGraphModel => {
  const nodes: TExposureNode[] = []
  const edges = new Map<string, Edge>()
  const environments = new Map<string, TColumnEntry<{ label: string }>>()
  const sources = new Map<string, TColumnEntry<{ label: string }>>()
  const assets = new Map<string, TColumnEntry<{ label: string; isOwner: boolean; assetId: string | null }>>()
  const reportYs = new Map<string, number>()
  const ownerReportIds = new Map<string, Set<string>>()
  const assetEnvironments = new Map<string, Set<string>>()
  const sourceReportPaths = new Set<string>()
  const showAssetEnvironments = groups.length > 1
  let rowIndex = 0

  const addEdge = (source: string, target: string, isOpen: boolean) => {
    const id = `${source}->${target}`
    const existing = edges.get(id)
    if (existing?.data?.isOpen) return
    edges.set(id, {
      id,
      source,
      target,
      animated: isOpen && animate,
      data: { isOpen },
      style: { stroke: 'var(--color-muted-foreground)', strokeWidth: 1.25, strokeDasharray: isOpen ? '5 4' : undefined, opacity: isOpen ? 0.9 : 0.6 },
    })
  }

  const placeColumns = () => ({
    environments: placeColumn(environments, HEADER_OFFSET),
    sources: placeColumn(sources, HEADER_OFFSET),
    assets: placeColumn(assets, HEADER_OFFSET),
  })

  const nextRowIndex = () => {
    const placed = placeColumns()
    const bottom = Math.max(...[placed.environments, placed.sources, placed.assets].map((column) => (column.at(-1)?.y ?? 0) + ROW_HEIGHT), rowIndex * ROW_HEIGHT + HEADER_OFFSET)
    return Math.ceil((bottom - HEADER_OFFSET) / ROW_HEIGHT)
  }

  groups.forEach((group) => {
    const envId = `env:${group.environment}`

    group.rows.forEach((row) => {
      const reportId = `report:${row.report.id}`
      const sourceLabel = row.report.source || 'Unknown source'
      const sourceId = `source:${group.environment}:${sourceLabel}`
      const { nodeId, assetId, assetLabel, isOwner } = assetTarget(group.environment, row)

      const knownY = reportYs.get(reportId)
      const reportY = knownY ?? rowIndex * ROW_HEIGHT + HEADER_OFFSET
      if (knownY === undefined) {
        reportYs.set(reportId, reportY)
        rowIndex += 1
        const { dueDate } = getVulnerabilityDueDate(row.report, slaDefinitions)
        const dueLabel = row.isOpen && dueDate ? `due ${formatDate(dueDate.toISOString())}` : null
        const hiddenAssetCount = countHiddenAssets(row.report)
        const subtitle = [row.report.manifestPath, dueLabel, hiddenAssetCount > 0 ? `+${pluralizeWithCount(hiddenAssetCount, 'more asset')}` : null].filter(Boolean).join(' · ')
        nodes.push({
          id: reportId,
          type: 'exposure',
          position: { x: COLUMN_X.report, y: reportY },
          data: {
            kind: 'report',
            report: row.report,
            title: exposureStatusLabel(row),
            subtitle: subtitle || row.report.externalID,
            dueLabel,
            isOpen: row.isOpen,
            isCurrent: row.isCurrent,
          },
          draggable: false,
          selectable: false,
          style: INTERACTIVE_NODE_STYLE,
        })
      }

      const sourceReportPath = `${sourceId}->${reportId}`
      if (!sourceReportPaths.has(sourceReportPath)) {
        sourceReportPaths.add(sourceReportPath)
        collect(environments, envId, reportY, { label: group.environment })
        collect(sources, sourceId, reportY, { label: sourceLabel })
        addEdge(envId, sourceId, row.isOpen)
        addEdge(sourceId, reportId, row.isOpen)
      }

      collect(assets, nodeId, reportY, { label: assetLabel, isOwner, assetId })
      assetEnvironments.set(nodeId, (assetEnvironments.get(nodeId) ?? new Set<string>()).add(group.environment))
      if (isOwner) ownerReportIds.set(nodeId, (ownerReportIds.get(nodeId) ?? new Set<string>()).add(row.report.id))
      addEdge(reportId, nodeId, row.isOpen)
    })

    rowIndex = nextRowIndex()
  })

  const placed = placeColumns()
  placed.environments.forEach(({ id, label, y }) =>
    nodes.push({ id, type: 'exposure', position: { x: COLUMN_X.environment, y: y + ENVIRONMENT_CHIP_OFFSET }, data: { kind: 'environment', title: label }, draggable: false, selectable: false }),
  )
  placed.sources.forEach(({ id, label, y }) => nodes.push({ id, type: 'exposure', position: { x: COLUMN_X.source, y }, data: { kind: 'source', title: label }, draggable: false, selectable: false }))
  placed.assets.forEach(({ id, label, count, y, isOwner, assetId }) =>
    nodes.push({
      id,
      type: 'exposure',
      position: { x: COLUMN_X.asset, y },
      data: isOwner
        ? { kind: 'owner', title: label, reportIds: [...(ownerReportIds.get(id) ?? [])] }
        : {
            kind: 'asset',
            title: label,
            subtitle: [pluralizeWithCount(count, 'report'), ...(showAssetEnvironments ? [...(assetEnvironments.get(id) ?? [])] : [])].join(' · '),
            assetId,
          },
      draggable: false,
      selectable: false,
      style: assetId || isOwner ? INTERACTIVE_NODE_STYLE : undefined,
    }),
  )

  return { nodes, edges: [...edges.values()], height: Math.max(rowIndex, 1) * ROW_HEIGHT + HEADER_OFFSET * 4 }
}

type TExposureMapGraphProps = {
  groups: TEnvironmentGroup[]
  slaDefinitions: SlaDefinitionsNodeNonNull[]
  footer?: React.ReactNode
}

const ExposureMapGraph: React.FC<TExposureMapGraphProps> = ({ groups, slaDefinitions, footer }) => {
  const prefersReducedMotion = usePrefersReducedMotion()
  const { nodes, edges, height } = useMemo(() => buildGraph(groups, slaDefinitions, !prefersReducedMotion), [groups, slaDefinitions, prefersReducedMotion])

  return (
    <div className="rounded-lg border">
      <div className="overflow-x-auto">
        <div className="min-w-[960px]">
          <div className="grid grid-cols-[200px_200px_320px_minmax(0,1fr)] border-b px-3 py-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {EXPOSURE_COLUMNS.map((column) => (
              <span key={column}>{column}</span>
            ))}
          </div>
          <div style={{ height }} className="w-full">
            <ReactFlow<TExposureNode, Edge> {...STATIC_FLOW_PROPS} nodes={nodes} edges={edges} nodeTypes={NODE_TYPES} defaultViewport={{ x: 12, y: 8, zoom: 1 }}>
              <Background gap={24} size={0} />
            </ReactFlow>
          </div>
        </div>
      </div>
      {footer && <div className="flex flex-wrap items-center justify-center gap-3 px-3 pt-1 pb-3">{footer}</div>}
    </div>
  )
}

export default ExposureMapGraph
