'use client'

import { activatable } from '@theopenlane/ui/lib/a11y'
import React, { useMemo, useRef, useState, useEffect } from 'react'
import ReactDOM from 'react-dom'
import ForceGraph, { type ForceGraphMethods, type NodeObject } from 'react-force-graph-2d'
import usePlateEditor from '../plate/usePlateEditor'
import { ExternalLink, Info, PencilLine, SlidersHorizontal, X, XIcon } from 'lucide-react'
import { ObjectAssociationMap } from '@/components/shared/enum-mapper/object-association-enum.tsx'
import { getHrefForObjectType, type NormalizedObject } from '@/utils/getHrefForObjectType.ts'
import { type Section, type TBaseAssociatedNode, type TEdgeNode } from '@/components/shared/object-association/types/object-association-types.ts'
import { useTheme } from 'next-themes'
import { useSheetNavigation, isSheetKind, FULL_PAGE_KINDS } from '@/providers/sheet-navigation-provider'
import { useRouter } from 'next/navigation'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@theopenlane/ui/tooltip'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { getAssociationDescription, getAssociationDisplayModel } from '@/components/shared/object-association/utils'
import { getObjectDisplayName } from '@/utils/object-display-name'

interface IGraphNode {
  id: string
  name: string
  type: string
  isCenter?: boolean
  count?: number
  fx?: number
  fy?: number
}

type TGraphLink = { source: string; target: string }

type TCenterNode = {
  type: string
  node: TBaseAssociatedNode
}

type TObjectAssociationGraphProps = {
  controlId?: string
  centerNode: TCenterNode
  sections: Section
  isFullscreen: boolean
  closeFullScreen: () => void
  onGroupSelect?: (group: string | null) => void
  clearGroupRef?: React.MutableRefObject<(() => void) | null>
  onItemClick?: (id: string, kind: string) => void
  removable?: boolean
  onRemove?: (objectId: string, kind: string) => void
}

type TGroupItem = TBaseAssociatedNode & { link: string }

type TGroupData = {
  label: string
  count: number
  items: TGroupItem[]
}

const NODE_RADIUS = 7
const GROUP_NODE_RADIUS = 12
const FONT_SIZE = 12
const LABEL_PADDING = 4
const PILL_ICON_SIZE = 6
const PILL_PADDING = 3
const PILL_GAP = 2
const PILL_HEIGHT = 11
const PILL_CORNER_RADIUS = 22
const COUNT_FONT_SIZE = 6
const LABEL_OFFSET = 4
const LABEL_MIN_SCREEN_GAP = 4
const MIN_FIT_PADDING = 60

type TRect = { left: number; top: number; right: number; bottom: number }

type TNodeMetrics = { pillWidth: number; labelWidth: number; countText: string }

const rectsOverlap = (a: TRect, b: TRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

const measureNode = (ctx: CanvasRenderingContext2D, node: IGraphNode): TNodeMetrics => {
  const countText = String(node.count || 0)
  ctx.save()
  ctx.font = `${COUNT_FONT_SIZE}px sans-serif`
  const pillWidth = node.isCenter ? PILL_ICON_SIZE + PILL_PADDING * 2 : PILL_ICON_SIZE + PILL_GAP + ctx.measureText(countText).width + PILL_PADDING * 2
  ctx.font = `${FONT_SIZE}px sans-serif`
  const labelWidth = ctx.measureText(node.name).width
  ctx.restore()
  return { pillWidth, labelWidth, countText }
}

const getPillRect = (node: NodeObject<IGraphNode>, { pillWidth }: TNodeMetrics): TRect => {
  const x = node.x ?? 0
  const y = node.y ?? 0
  return { left: x - pillWidth / 2, top: y - PILL_HEIGHT / 2, right: x + pillWidth / 2, bottom: y + PILL_HEIGHT / 2 }
}

const getLabelRect = (node: NodeObject<IGraphNode>, { labelWidth }: TNodeMetrics, globalScale: number, margin = 0): TRect => {
  const halfWidth = labelWidth / globalScale / 2 + margin
  const x = node.x ?? 0
  const top = (node.y ?? 0) + PILL_HEIGHT / 2 + LABEL_OFFSET
  return { left: x - halfWidth, top: top - margin, right: x + halfWidth, bottom: top + FONT_SIZE / globalScale + margin }
}

const doLabelsFit = (nodes: NodeObject<IGraphNode>[], metricsOf: (node: IGraphNode) => TNodeMetrics, globalScale: number, screenGap: number) => {
  const margin = screenGap / globalScale
  const pills = nodes.map((node) => ({ node, rect: getPillRect(node, metricsOf(node)) }))
  const labels = nodes.filter((node) => !node.isCenter).map((node) => ({ node, rect: getLabelRect(node, metricsOf(node), globalScale, margin) }))

  return labels.every(
    (label) => labels.every((other) => other.node === label.node || !rectsOverlap(label.rect, other.rect)) && pills.every((pill) => pill.node === label.node || !rectsOverlap(label.rect, pill.rect)),
  )
}

const CustomTooltipContent = ({ node, interactive }: { node: TBaseAssociatedNode & { link: string }; interactive?: boolean }) => {
  const { convertToReadOnly } = usePlateEditor()
  const display = getAssociationDisplayModel(node, node.__typename)

  return (
    <div>
      <div className="grid grid-cols-[max-content_1fr] gap-x-4 items-center border-b pb-2">
        <div className="flex items-center gap-1">
          <SlidersHorizontal size={12} />
          <span className="font-medium">Name</span>
        </div>
        {interactive ? (
          <span className="cursor-pointer wrap-break-word hover:underline inline-flex items-center gap-1" {...activatable(() => window.open(node.link, '_blank'))}>
            {display.name}
            <ExternalLink size={12} />
          </span>
        ) : (
          <span className="wrap-break-word">{display.name}</span>
        )}
      </div>
      {display.showType && (
        <div className="grid grid-cols-[max-content_1fr] gap-x-4 items-center border-b pb-2 pt-2">
          <div className="flex items-center gap-1">
            <Info size={12} />
            <span className="font-medium">Type</span>
          </div>
          <span className="wrap-break-word">{display.typeLabel}</span>
        </div>
      )}
      <div className="flex flex-col pt-2">
        <div className="flex items-center gap-1">
          <PencilLine size={12} />
          <span className="font-medium">{display.detailLabel}</span>
        </div>
        <div className="line-clamp-4">{display.detailContentIsRichText ? convertToReadOnly(display.detailContent) : display.detailContent}</div>
      </div>
    </div>
  )
}

const ObjectAssociationGraph: React.FC<TObjectAssociationGraphProps> = ({
  centerNode,
  sections,
  isFullscreen,
  closeFullScreen,
  controlId,
  onGroupSelect,
  clearGroupRef,
  removable,
  onRemove,
  onItemClick,
}) => {
  const sheetNavigation = useSheetNavigation()
  const router = useRouter()
  const containerRef = useRef<HTMLDivElement>(null)
  const [dimensions, setDimensions] = useState({ width: 300, height: 300 })
  const fgRef = useRef<ForceGraphMethods | undefined>(undefined)
  const [hoverNode, setHoverNode] = useState<NodeObject<IGraphNode> | null>(null)
  const showLabelsRef = useRef(true)
  const nodeMetricsRef = useRef<{ nodes: IGraphNode[]; metrics: Map<string, TNodeMetrics> } | null>(null)
  const { resolvedTheme } = useTheme()
  const [showFullscreen, setShowFullscreen] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null)

  useEffect(() => {
    if (isFullscreen) {
      setShowFullscreen(true)
    } else {
      setSelectedGroup(null)
      const timeout = setTimeout(() => setShowFullscreen(false), 300)
      return () => clearTimeout(timeout)
    }
  }, [isFullscreen])

  useEffect(() => {
    onGroupSelect?.(selectedGroup)
  }, [selectedGroup, onGroupSelect])

  useEffect(() => {
    if (clearGroupRef) {
      clearGroupRef.current = () => setSelectedGroup(null)
    }
  }, [clearGroupRef])

  useEffect(() => {
    if (!containerRef.current) return
    const updateSize = () => {
      if (!containerRef.current) return
      const { width, height } = containerRef.current.getBoundingClientRect()
      setDimensions({ width, height })
    }
    updateSize()
    const resizeObserver = new ResizeObserver(updateSize)
    resizeObserver.observe(containerRef.current)
    window.addEventListener('resize', updateSize)
    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', updateSize)
    }
  }, [isFullscreen])

  const getType = (type: string): string => {
    // first check if its a enum type
    const pluralType = type.endsWith('s') ? type : `${type}s`
    if (Object.values(ObjectTypes).includes(pluralType as ObjectTypes)) {
      return type
    }

    switch (type) {
      case 'controls':
        return ObjectTypes.CONTROL
      case 'subcontrols':
        return ObjectTypes.SUBCONTROL
      case 'risks':
        return ObjectTypes.RISK
      case 'policies':
        return ObjectTypes.INTERNAL_POLICY
      case 'procedures':
        return ObjectTypes.PROCEDURE
      case 'tasks':
        return ObjectTypes.TASK
      case 'programs':
        return ObjectTypes.PROGRAM
      case 'controlObjectives':
        return ObjectTypes.CONTROL_OBJECTIVE
      case 'identityHolders':
        return ObjectTypes.IDENTITY_HOLDER
      default:
        return 'Unknown'
    }
  }
  const resolveCssVar = (varName: string) => {
    return getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
  }
  const extractNodes = (edges: TEdgeNode[] | null | undefined): TBaseAssociatedNode[] => (edges ?? []).map((edge) => edge?.node).filter((node): node is TBaseAssociatedNode => !!node)

  const groupedSections = useMemo(() => {
    const groups: Record<string, TGroupData> = {}

    Object.entries(sections).forEach(([sectionType, connection]) => {
      if (!connection) return
      const mapEntry = ObjectAssociationMap[sectionType as keyof typeof ObjectAssociationMap]

      if ('edges' in connection && Array.isArray(connection.edges)) {
        const nodes = extractNodes(connection.edges)
        if (nodes.length === 0) return
        groups[sectionType] = {
          label: mapEntry?.label || sectionType,
          count: nodes.length,
          items: nodes.map((node) => ({
            ...node,
            description: getAssociationDescription(node),
            displayID: node.displayID || node.id,
            link:
              sectionType === 'subcontrols' && controlId ? getHrefForObjectType(sectionType, { ...node, controlId } as NormalizedObject) : getHrefForObjectType(sectionType, node as NormalizedObject),
            __typename: getType(sectionType),
          })),
        }
      } else {
        const singleNode = connection as unknown as { id: string; name?: string; refCode?: string }
        if (!singleNode.id) return
        groups[sectionType] = {
          label: mapEntry?.label || sectionType,
          count: 1,
          items: [
            {
              ...singleNode,
              displayID: singleNode.id,
              link: getHrefForObjectType(sectionType, singleNode as NormalizedObject),
              __typename: getType(sectionType),
            },
          ],
        }
      }
    })

    return groups
  }, [sections, controlId])

  const { graphData, colorMap, centerNodeMeta } = useMemo(() => {
    const displayText = getObjectDisplayName(centerNode.node)
    const nodes: IGraphNode[] = [{ id: centerNode.node.id, name: displayText, type: centerNode.type, isCenter: true }]
    const links: TGraphLink[] = []
    const colorMap: Record<string, string> = {}

    const centerMeta: TBaseAssociatedNode & { link: string } = {
      ...centerNode.node,
      description: getAssociationDescription(centerNode.node),
      displayID: centerNode.node.displayID || centerNode.node.id,
      link: getHrefForObjectType(centerNode.type, centerNode.node as NormalizedObject),
      __typename: getType(centerNode.type),
    }

    if (!colorMap[centerNode.type])
      colorMap[centerNode.type] = ObjectAssociationMap[centerNode.type as keyof typeof ObjectAssociationMap]
        ? resolveCssVar(ObjectAssociationMap[centerNode.type as keyof typeof ObjectAssociationMap]?.color ?? '')
        : '#ccc'

    Object.entries(groupedSections).forEach(([sectionType, group]) => {
      if (!colorMap[sectionType]) {
        colorMap[sectionType] = ObjectAssociationMap[sectionType as keyof typeof ObjectAssociationMap]
          ? resolveCssVar(ObjectAssociationMap[sectionType as keyof typeof ObjectAssociationMap]?.color ?? '')
          : '#ccc'
      }
      nodes.push({
        id: sectionType,
        name: group.label,
        type: sectionType,
        count: group.count,
      })
      links.push({ source: centerNode.node.id, target: sectionType })
    })

    return { graphData: { nodes, links }, colorMap, centerNodeMeta: centerMeta }
  }, [centerNode, groupedSections])

  const getNodeMetrics = (ctx: CanvasRenderingContext2D, node: IGraphNode) => {
    if (nodeMetricsRef.current?.nodes !== graphData.nodes) {
      nodeMetricsRef.current = { nodes: graphData.nodes, metrics: new Map() }
    }
    const { metrics } = nodeMetricsRef.current
    const cached = metrics.get(node.id)
    if (cached) return cached
    const measured = measureNode(ctx, node)
    metrics.set(node.id, measured)
    return measured
  }

  useEffect(() => {
    if (!fgRef.current || selectedGroup) return
    const fg = fgRef.current
    const labelSpace = FONT_SIZE + LABEL_PADDING + 10
    const maxR = Math.min(dimensions.width, dimensions.height) / 4 - labelSpace - GROUP_NODE_RADIUS
    const R = Math.max(GROUP_NODE_RADIUS * 3, maxR)

    const peripheralNodes = graphData.nodes.filter((n) => !n.isCenter)
    const measureCtx = document.createElement('canvas').getContext('2d')
    const widestLabel = measureCtx ? Math.max(0, ...peripheralNodes.map((node) => measureNode(measureCtx, node).labelWidth)) : 0
    const fitPadding = Math.max(MIN_FIT_PADDING, widestLabel / 2 + LABEL_MIN_SCREEN_GAP)
    graphData.nodes.forEach((n) => {
      if (n.isCenter) {
        n.fx = 0
        n.fy = 0
      }
    })
    peripheralNodes.forEach((node, i) => {
      const angle = (2 * Math.PI * i) / peripheralNodes.length - Math.PI / 2 + Math.PI / 6
      node.fx = R * Math.cos(angle)
      node.fy = R * Math.sin(angle)
    })

    fg.d3Force('charge', null)
    fg.d3Force('link')?.distance(R)

    const hasPeripheralNodes = peripheralNodes.length > 0
    const timer = setTimeout(() => {
      if (hasPeripheralNodes) {
        if (peripheralNodes.length < 2) {
          // With only 1 node, zoomToFit over-zooms. Manually match the 2-node zoom level.
          fg.centerAt(0, 0, 400)
          const viewportMin = Math.min(dimensions.width, dimensions.height)
          fg.zoom((viewportMin - 120) / (R * 2.5), 400)
        } else {
          fg.zoomToFit(400, fitPadding)
        }
      } else {
        fg.centerAt(0, 0, 400)
        fg.zoom(Math.min(dimensions.width, dimensions.height) / (NODE_RADIUS * 16), 400)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [centerNode.type, dimensions, graphData, selectedGroup])

  const getTooltipPosition = (x: number, y: number, tooltipEl: HTMLDivElement, isCenter: boolean) => {
    if (!fgRef.current || !tooltipEl || !containerRef.current) return { x: 0, y: 0 }

    const pos = fgRef.current.graph2ScreenCoords(x, y)
    const containerRect = containerRef.current.getBoundingClientRect()
    const tooltipRect = tooltipEl.getBoundingClientRect()
    const tooltipWidth = tooltipRect.width
    const tooltipHeight = tooltipRect.height
    const padding = 8
    const gap = 6

    const globalScale = fgRef.current.zoom?.() ?? 1
    const nodeScreenRadius = (isCenter ? NODE_RADIUS : GROUP_NODE_RADIUS) * globalScale + gap

    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight

    const screenX = containerRect.left + pos.x
    const screenY = containerRect.top + pos.y

    let left: number
    const spaceRight = viewportWidth - (screenX + nodeScreenRadius)
    if (spaceRight >= tooltipWidth + padding) {
      left = screenX + nodeScreenRadius
    } else {
      left = screenX - nodeScreenRadius - tooltipWidth
    }

    let top = screenY - tooltipHeight / 2

    left = Math.max(padding, Math.min(left, viewportWidth - tooltipWidth - padding))
    top = Math.max(padding, Math.min(top, viewportHeight - tooltipHeight - padding))

    return { x: left, y: top }
  }

  const coloredIconImages = useMemo(() => {
    const icons: Record<string, HTMLImageElement> = {}
    Object.entries(ObjectAssociationMap).forEach(([key, { svg }]) => {
      if (svg && colorMap[key]) {
        const coloredSvg = svg.replaceAll('currentColor', colorMap[key])
        const img = new Image()
        img.src = `data:image/svg+xml;charset=utf8,${encodeURIComponent(coloredSvg)}`
        icons[key] = img
      }
    })
    return icons
  }, [colorMap])

  const renderDetailList = () => {
    if (!selectedGroup || !groupedSections[selectedGroup]) return null
    const group = groupedSections[selectedGroup]
    const mapEntry = ObjectAssociationMap[selectedGroup as keyof typeof ObjectAssociationMap]
    const typeColor = colorMap[selectedGroup] || '#ccc'
    const TypeIcon = mapEntry?.icon

    return (
      <div className="flex flex-col h-full overflow-auto">
        <div className="flex items-center gap-2 mb-4">
          {TypeIcon && <TypeIcon className="size-5 shrink-0" aria-hidden />}
          <span className="text-sm font-normal">{group.label}</span>
          <span
            className="text-xs font-normal px-1.5 py-0.5"
            style={{
              borderRadius: '4px',
              border: `1px solid ${resolvedTheme === 'dark' ? 'rgba(255, 255, 255, 0.12)' : '#CED6DA'}`,
              background: resolvedTheme === 'dark' ? '#394B58' : '#EFF4F5',
              color: resolvedTheme === 'dark' ? '#ffffff' : '#6B7682',
            }}
          >
            {group.count}
          </span>
        </div>

        <TooltipProvider delayDuration={300}>
          <div className="flex flex-col gap-1">
            {group.items.map((item: TGroupItem) => {
              const handleChipClick = () => {
                if (onItemClick && selectedGroup && isSheetKind(selectedGroup)) {
                  onItemClick(item.id, selectedGroup)
                } else if (sheetNavigation && selectedGroup && isSheetKind(selectedGroup)) {
                  sheetNavigation.openSheet(item.id, selectedGroup)
                } else if (selectedGroup && FULL_PAGE_KINDS.has(selectedGroup) && item.link) {
                  router.push(item.link)
                } else {
                  window.open(item.link, '_blank')
                }
              }

              return (
                <Tooltip key={item.id}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={handleChipClick}
                      style={{ border: `1px solid ${typeColor}` }}
                      className="inline-flex items-center gap-1 text-left px-2 py-1 rounded-full text-sm cursor-pointer mb-3 w-fit"
                    >
                      {getObjectDisplayName(item)}
                      {removable && onRemove && (
                        <XIcon
                          size={12}
                          className="cursor-pointer ml-1"
                          onClick={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                            if (selectedGroup) onRemove(item.id, selectedGroup)
                          }}
                        />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="max-w-75 p-2 text-xs border">
                    <CustomTooltipContent node={item} interactive />
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        </TooltipProvider>
      </div>
    )
  }

  const renderGraph = () => (
    <>
      <ForceGraph
        ref={fgRef}
        width={dimensions.width}
        height={dimensions.height}
        graphData={graphData}
        linkColor={() => (resolvedTheme === 'dark' ? '#394B58' : '#E1E7EA')}
        linkWidth={() => 2}
        enableNodeDrag={false}
        autoPauseRedraw={false}
        nodeLabel={() => ''}
        onNodeHover={(node) => {
          const graphNode = node as NodeObject<IGraphNode> | null
          setHoverNode(graphNode)
          if (containerRef.current) containerRef.current.style.cursor = node ? 'pointer' : 'default'
        }}
        onNodeClick={(node) => {
          const graphNode = node as NodeObject<IGraphNode>
          setHoverNode(null)
          if (graphNode.isCenter) {
            if (centerNodeMeta.link) window.open(centerNodeMeta.link, '_blank')
          } else {
            setSelectedGroup(graphNode.type)
          }
        }}
        onRenderFramePre={(ctx, globalScale) => {
          const screenGap = showLabelsRef.current ? LABEL_MIN_SCREEN_GAP : LABEL_MIN_SCREEN_GAP * 2
          showLabelsRef.current = doLabelsFit(graphData.nodes, (node) => getNodeMetrics(ctx, node), globalScale, screenGap)
        }}
        nodeCanvasObject={(node, ctx, globalScale) => {
          const graphNode = node as NodeObject<IGraphNode>
          const typeColor = colorMap[graphNode.type] || '#ccc'
          const metrics = getNodeMetrics(ctx, graphNode)
          const pill = getPillRect(graphNode, metrics)

          ctx.beginPath()
          ctx.roundRect(pill.left, pill.top, pill.right - pill.left, PILL_HEIGHT, PILL_CORNER_RADIUS)
          ctx.fillStyle = resolvedTheme === 'dark' ? '#1f2937' : '#ffffff'
          ctx.fill()
          ctx.save()
          ctx.globalAlpha = 0.16
          ctx.fillStyle = typeColor
          ctx.fill()
          ctx.globalAlpha = 0.24
          ctx.strokeStyle = typeColor
          ctx.lineWidth = 0.8
          ctx.stroke()
          ctx.restore()

          const contentX = pill.left + PILL_PADDING
          const coloredIcon = coloredIconImages[graphNode.type]
          if (coloredIcon?.complete) {
            ctx.drawImage(coloredIcon, contentX, (node.y ?? 0) - PILL_ICON_SIZE / 2, PILL_ICON_SIZE, PILL_ICON_SIZE)
          }

          if (graphNode.isCenter) return

          ctx.font = `${COUNT_FONT_SIZE}px sans-serif`
          ctx.fillStyle = resolvedTheme === 'dark' ? '#FFFFFF' : '#09151D'
          ctx.textAlign = 'left'
          ctx.textBaseline = 'middle'
          ctx.fillText(metrics.countText, contentX + PILL_ICON_SIZE + PILL_GAP, (node.y ?? 0) + 0.4)

          if (!showLabelsRef.current) return

          ctx.font = `${FONT_SIZE / globalScale}px sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'top'
          ctx.fillText(graphNode.name, node.x ?? 0, getLabelRect(graphNode, metrics, globalScale).top)
        }}
        nodePointerAreaPaint={(node, color, ctx) => {
          const graphNode = node as NodeObject<IGraphNode>
          const pill = getPillRect(graphNode, getNodeMetrics(ctx, graphNode))
          ctx.beginPath()
          ctx.roundRect(pill.left, pill.top, pill.right - pill.left, PILL_HEIGHT, PILL_CORNER_RADIUS)
          ctx.fillStyle = color
          ctx.fill()
        }}
      />

      {hoverNode?.id &&
        hoverNode.isCenter &&
        centerNodeMeta &&
        ReactDOM.createPortal(
          <div
            ref={(el) => {
              if (!el) return
              const { x, y } = getTooltipPosition(hoverNode.x ?? 0, hoverNode.y ?? 0, el, true)
              el.style.left = `${x}px`
              el.style.top = `${y}px`
            }}
            style={{
              position: 'fixed',
              pointerEvents: 'none',
              background: 'var(--popover)',
              color: 'var(--popover-foreground)',
              border: '1px solid var(--border)',
              padding: '8px',
              borderRadius: '4px',
              zIndex: 11000,
              maxWidth: 300,
              fontSize: '0.75rem',
              lineHeight: '1rem',
              whiteSpace: 'pre-wrap',
            }}
          >
            <CustomTooltipContent node={centerNodeMeta} />
          </div>,
          document.body,
        )}

      {hoverNode?.id &&
        !hoverNode.isCenter &&
        groupedSections[hoverNode.type] &&
        ReactDOM.createPortal(
          <div
            ref={(el) => {
              if (!el) return
              const { x, y } = getTooltipPosition(hoverNode.x ?? 0, hoverNode.y ?? 0, el, false)
              el.style.left = `${x}px`
              el.style.top = `${y}px`
            }}
            style={{
              position: 'fixed',
              pointerEvents: 'none',
              background: 'var(--popover)',
              color: 'var(--popover-foreground)',
              border: '1px solid var(--border)',
              padding: '8px',
              borderRadius: '6px',
              zIndex: 11000,
              maxWidth: 300,
              fontSize: '0.75rem',
              lineHeight: '1.25rem',
            }}
          >
            <div className="font-medium">{groupedSections[hoverNode.type].label}</div>
            {groupedSections[hoverNode.type].items.map((item) => (
              <div key={item.id}>{getObjectDisplayName(item)}</div>
            ))}
          </div>,
          document.body,
        )}
    </>
  )

  const renderContent = () => (
    <>
      <div style={{ display: selectedGroup ? 'none' : 'block', width: '100%', height: '100%' }}>{renderGraph()}</div>
      {selectedGroup && renderDetailList()}
    </>
  )

  return (
    <>
      {showFullscreen ? (
        ReactDOM.createPortal(
          <div
            {...activatable(closeFullScreen)}
            className={`fixed inset-0 z-10000 flex items-center justify-center bg-black bg-opacity-50 transition-opacity duration-300 ${isFullscreen ? 'opacity-100' : 'opacity-0'}`}
          >
            <div role="presentation" onClick={(e) => e.stopPropagation()} className="relative w-[90vw] h-[90vh] bg-white dark:bg-gray-800 rounded-lg shadow-lg p-2">
              <button onClick={closeFullScreen} className="absolute top-4 right-4 z-50 p-2 rounded hover:bg-opacity-80">
                <X size={20} />
              </button>

              <div ref={containerRef} className={`w-full ${isFullscreen ? 'h-full' : 'h-100'} transition-all duration-300`}>
                {renderContent()}
              </div>
            </div>
          </div>,
          document.body,
        )
      ) : (
        <div ref={containerRef} className={`w-full ${isFullscreen ? 'h-full' : 'h-75'} transition-all duration-300`}>
          {renderContent()}
        </div>
      )}
    </>
  )
}

export default ObjectAssociationGraph
