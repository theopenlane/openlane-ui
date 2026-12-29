'use client'

import { useRouter } from 'next/navigation'
import { flexRender, useTable } from '@tanstack/react-table'
import {
  tableFeatureSet,
  type CellData,
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnResizeDirection,
  type ColumnResizeMode,
  type ColumnSizingState,
  type Header,
  type OnChangeFn,
  type ExpandedState,
  type TableFeatureSet,
  type Row,
  type RowData,
  type Table as TanstackTable,
  type VisibilityState,
} from './table-types'

import {
  DndContext,
  DragOverlay,
  closestCenter,
  pointerWithin,
  useDraggable,
  useDroppable,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
  type Modifier,
  type PointerActivationConstraint,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { SortableContext, horizontalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable'
import { CSS, getEventCoordinates } from '@dnd-kit/utilities'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../table/table'
import { Button } from '../button/button'
import { memo, ReactElement, type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Input } from '../input/input'
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '../dropdown-menu/dropdown-menu'
import { ArrowDown, ArrowUp, ArrowUpDown, EyeIcon, GripVertical } from 'lucide-react'
import { OrderDirection } from '@repo/codegen/src/schema.ts'
import Pagination from '../pagination/pagination'
import { TPagination, TPaginationMeta } from '../pagination/types'
import { cn } from '../../lib/utils'
import { TableKeyValue } from '../data-table/table-key.ts'
import { isPinnedColumnId, reconcileColumnOrder, SELECT_COLUMN_ID, sortPinnedColumns } from './pinned-columns'
export { TruncatedCell } from './truncated-cell'

type CustomColumnDef<TData extends RowData> = ColumnDef<TData> & {
  meta?: {
    className?: string
  }
}

export type RowDragDropConfig<TData extends RowData> = {
  getRowId: (row: TData) => string
  getRowLabel: (row: TData) => string
  onDrop: (source: TData, target: TData) => void
  dropHint?: string
  exclusive?: boolean
  exclusiveHiddenColumnIds?: readonly string[]
}

const ROW_DRAG_TYPE = 'data-table-row'

const ROW_DRAG_ID_PREFIX = 'row-drag:'

const ROW_DRAG_IGNORED_TARGETS = 'button, a, input, select, textarea, label, [role="checkbox"], [role="menuitem"], [data-no-row-drag]'

const DRAG_ACTIVATION: PointerActivationConstraint = { distance: 5 }

const isRowDragId = (id: unknown) => typeof id === 'string' && id.startsWith(ROW_DRAG_ID_PREFIX)

type RowDragPayload<TData extends RowData> = { type: typeof ROW_DRAG_TYPE; row: TData }

type RowDragData<TData extends RowData> = RowDragPayload<TData> | Record<string, unknown> | null | undefined

const isRowDragPayload = <TData extends RowData>(data: RowDragData<TData>): data is RowDragPayload<TData> => !!data && data.type === ROW_DRAG_TYPE && 'row' in data

const readRowPayload = <TData extends RowData>(data: RowDragData<TData>): TData | null => (isRowDragPayload<TData>(data) ? data.row : null)

const ROW_DRAG_OVERLAY_CURSOR_OFFSET_X = -15

const ROW_DRAG_OVERLAY_CURSOR_OFFSET_Y = -27.5

const snapOverlayToCursor: Modifier = ({ activatorEvent, transform }) => {
  const activationCoordinates = activatorEvent ? getEventCoordinates(activatorEvent) : null
  if (!activationCoordinates) return transform
  return {
    ...transform,
    x: activationCoordinates.x + transform.x + ROW_DRAG_OVERLAY_CURSOR_OFFSET_X,
    y: activationCoordinates.y + transform.y + ROW_DRAG_OVERLAY_CURSOR_OFFSET_Y,
  }
}

const ROW_DRAG_OVERLAY_MODIFIERS = [snapOverlayToCursor]

const setRowDraggingCursor = (dragging: boolean) => {
  if (typeof document === 'undefined') return
  if (dragging) {
    document.body.dataset.rowDragging = 'true'
  } else {
    delete document.body.dataset.rowDragging
  }
}

const ROW_DRAG_OVERLAY_STYLE = { top: 0, left: 0, width: 'auto', height: 'auto' }

const tableCollisionDetection: CollisionDetection = (args) => {
  if (!isRowDragId(args.active.id)) {
    return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((container) => !isRowDragPayload(container.data.current)) })
  }
  return pointerWithin({ ...args, droppableContainers: args.droppableContainers.filter((container) => isRowDragPayload(container.data.current) && container.id !== args.active.id) })
}

type TStickyOption = { stickyHeader: true; stickyDialogHeader?: false } | { stickyHeader?: false; stickyDialogHeader: true } | { stickyHeader?: false; stickyDialogHeader?: false }

interface BaseDataTableProps<TData extends RowData> {
  columns: CustomColumnDef<TData>[]
  loading?: boolean
  data: TData[]
  showFilter?: boolean
  showVisibility?: boolean
  noResultsText?: string
  noDataMarkup?: ReactElement
  onRowClick?: (rowData: TData) => void
  rowHref?: (rowData: TData) => string
  sortFields?: { key: string; label: string }[]
  onSortChange?: (sortCondition: any[]) => void
  pagination?: TPagination | null
  onPaginationChange?: (arg: TPagination) => void
  paginationMeta?: TPaginationMeta
  manualPagination?: boolean
  pageSizeOptions?: number[]
  wrapperClass?: string
  columnVisibility?: VisibilityState
  setColumnVisibility?: React.Dispatch<React.SetStateAction<VisibilityState>>
  footer?: ReactElement | null
  tableKey: TableKeyValue | undefined
  sorting?: { field: string; direction?: OrderDirection }[] | undefined
  renderExpandedRow?: (row: Row<TData>) => React.ReactNode
  expansion?: { expanded: ExpandedState; onExpandedChange: OnChangeFn<ExpandedState> }
  rowDragDrop?: RowDragDropConfig<TData>
  getRowClass?: (row: TData) => string | undefined
  getRowId?: (row: TData) => string
}

type DataTableProps<TData extends RowData> = BaseDataTableProps<TData> & TStickyOption

export const STORAGE_COLUMN_ORDER_KEY_PREFIX = 'column-order:'
export type SortCondition<TField extends string> = {
  field: TField
  direction: OrderDirection
}

export function getInitialColumnOrder(tableKey: TableKeyValue): string[] {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(`${STORAGE_COLUMN_ORDER_KEY_PREFIX}${tableKey}`)
    if (stored) {
      try {
        const parsed: unknown = JSON.parse(stored)
        if (Array.isArray(parsed) && parsed.every((id) => typeof id === 'string')) return parsed
      } catch {}
    }
  }
  return []
}

const STICKY_SELECT_HEADER_CLASS = 'left-0 z-20'

const STICKY_SELECT_CELL_CLASS = [
  'sticky left-0 z-1',
  'before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:hidden before:bg-(--surface,var(--color-secondary)) group-data-[scrolled-x]/data-table:before:block',
  'after:pointer-events-none after:absolute after:inset-0 after:-z-1 after:hidden after:bg-card after:opacity-0 after:transition-opacity after:duration-500 group-hover:after:opacity-100 group-data-[scrolled-x]/data-table:after:block',
]

const normalizeKey = (key: string) => key.replace(/_/g, '').toLowerCase()
const cssVarKey = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '')

const resolveColumnId = <TData extends RowData>(col: CustomColumnDef<TData>): string => {
  if (col.id) return col.id
  const accessorKey = 'accessorKey' in col && typeof col.accessorKey === 'string' ? col.accessorKey : undefined
  if (accessorKey) return accessorKey.replace(/\./g, '_')
  return typeof col.header === 'string' ? col.header : ''
}

interface VisibleColumnInfo {
  id: string
  defSize: number
  minSize: number
  maxSize: number
}

function redistributeColumnWidths(visibleColumns: VisibleColumnInfo[], currentSizing: Record<string, number>, containerWidth: number, fixedMaxColumns: Set<string>): Record<string, number> {
  if (containerWidth <= 0 || visibleColumns.length === 0) return currentSizing

  const sizes: Record<string, number> = {}
  for (const col of visibleColumns) {
    sizes[col.id] = currentSizing[col.id] ?? col.defSize
  }

  const total = visibleColumns.reduce((sum, col) => sum + sizes[col.id], 0)
  if (total >= containerWidth) return sizes

  let deficit = containerWidth - total
  const capped = new Set<string>()

  // Iterative loop to handle columns hitting their maxSize cap
  for (let iter = 0; iter < visibleColumns.length && deficit > 0.5; iter++) {
    const growable = visibleColumns.filter((col) => !fixedMaxColumns.has(col.id) && !capped.has(col.id))
    if (growable.length === 0) break

    const growableTotal = growable.reduce((sum, col) => sum + sizes[col.id], 0)
    if (growableTotal <= 0) break

    let distributed = 0
    let newlyCapped = false

    for (const col of growable) {
      const share = (sizes[col.id] / growableTotal) * deficit
      const proposed = sizes[col.id] + share

      if (proposed >= col.maxSize) {
        distributed += col.maxSize - sizes[col.id]
        sizes[col.id] = col.maxSize
        capped.add(col.id)
        newlyCapped = true
      } else {
        distributed += share
        sizes[col.id] = Math.round(proposed * 100) / 100
      }
    }

    deficit -= distributed
    if (!newlyCapped) break
  }

  return sizes
}

const DEFAULT_COLUMN_MIN_SIZE = 60
const DEFAULT_COLUMN_MAX_SIZE = 4000

const AUTO_MIN_SIZE_CHAR_WIDTH = 8
const AUTO_MIN_SIZE_PADDING = 24
const AUTO_MIN_SIZE_SORT_ICON = 24
const AUTO_MIN_SIZE_GRIP_ICON = 18

function calcHeaderTextMinSize(header: unknown, hasSortField: boolean): number | undefined {
  if (typeof header !== 'string') return undefined
  const textWidth = (header.length + 2) * AUTO_MIN_SIZE_CHAR_WIDTH + AUTO_MIN_SIZE_PADDING
  const sortWidth = hasSortField ? AUTO_MIN_SIZE_SORT_ICON : 0
  return Math.max(DEFAULT_COLUMN_MIN_SIZE, textWidth + sortWidth + AUTO_MIN_SIZE_GRIP_ICON)
}

interface SortableHeaderCellProps<TData extends RowData> {
  header: Header<TData, unknown>
  sortField: { key: string; label: string } | undefined
  sorting: OrderDirection | undefined
  handleSortChange: (field: string) => void
  isLastHeader: boolean
}

function SortableHeaderCell<TData extends RowData>({ header, sortField, sorting, handleSortChange, isLastHeader }: SortableHeaderCellProps<TData>) {
  const isDragDisabled = isPinnedColumnId(header.column.id)
  const isSelectColumn = header.column.id === SELECT_COLUMN_ID
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: header.column.id, disabled: isDragDisabled })
  const columnCssKey = cssVarKey(header.column.id)
  const columnWidth = `var(--col-${columnCssKey})`
  const isResizing = header.column.getIsResizing()
  const ariaSort = sorting === OrderDirection.ASC ? 'ascending' : sorting === OrderDirection.DESC ? 'descending' : 'none'
  const columnLabel = typeof header.column.columnDef.header === 'string' ? header.column.columnDef.header : (sortField?.label ?? header.column.id)

  const style: CSSProperties = {
    position: isSelectColumn ? 'sticky' : 'relative',
    width: columnWidth,
    minWidth: columnWidth,
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <TableHead variant="data" className={cn('[&_svg]:shrink-0', isSelectColumn && STICKY_SELECT_HEADER_CLASS)} ref={setNodeRef} style={style} aria-sort={ariaSort}>
      {header.isPlaceholder ? null : (
        <div className="flex items-center gap-1">
          <div
            onClick={() => sortField?.key && handleSortChange(sortField.key)}
            className={cn('flex items-center gap-1 select-none', sortField ? 'cursor-pointer' : 'cursor-default')}
            style={{ flex: '1 1 auto' }}
            title={sortField ? `Sort by ${sortField.label}` : undefined}
            role={sortField ? 'button' : undefined}
            tabIndex={sortField ? 0 : -1}
            onKeyDown={(event) => {
              if (!sortField) return
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                handleSortChange(sortField.key)
              }
            }}
          >
            {flexRender(header.column.columnDef.header, header.getContext())}
            {sortField &&
              (sorting === OrderDirection.ASC ? (
                <ArrowUp size={16} className="text-primary" />
              ) : sorting === OrderDirection.DESC ? (
                <ArrowDown size={16} className="text-primary" />
              ) : (
                <ArrowUpDown size={16} className="text-gray-400" />
              ))}
          </div>
          {!isDragDisabled && (
            <button
              type="button"
              aria-label={`Reorder ${columnLabel} column`}
              className="order-first flex size-6 items-center justify-center cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 -my-1 -ml-[9px] shrink-0"
              {...attributes}
              {...listeners}
            >
              <GripVertical size={14} />
            </button>
          )}
        </div>
      )}
      {!isLastHeader && header.column.getCanResize() && (
        <div
          role="presentation"
          onDoubleClick={() => header.column.resetSize()}
          onMouseDown={header.getResizeHandler()}
          onTouchStart={header.getResizeHandler()}
          className={cn(
            'absolute right-0 top-0 h-full w-3 cursor-col-resize z-10 group/resizer select-none touch-none',
            'flex items-center justify-center',
            'opacity-80 hover:opacity-100 focus-visible:opacity-100',
            isResizing && 'opacity-100',
          )}
        >
          <div className={cn('h-3/5 w-px rounded-full transition duration-150', isResizing ? 'bg-primary' : 'bg-[var(--color-border)] opacity-70 group-hover/resizer:opacity-100')} />
        </div>
      )}
    </TableHead>
  )
}

const getLastPage = (totalCount: number, pageSize: number): Pick<TPagination, 'page' | 'query'> => {
  const page = Math.ceil(totalCount / pageSize)
  return { page, query: { last: totalCount - pageSize * (page - 1) } }
}

export function DataTable<TData extends RowData>({
  columns,
  loading = false,
  data,
  showFilter = false,
  showVisibility = false,
  noResultsText = 'No results',
  noDataMarkup,
  onRowClick,
  rowHref,
  sortFields,
  onSortChange,
  pagination,
  onPaginationChange,
  paginationMeta,
  manualPagination = false,
  pageSizeOptions,
  wrapperClass,
  setColumnVisibility,
  columnVisibility,
  footer,
  tableKey,
  sorting,
  stickyHeader = false,
  stickyDialogHeader = false,
  renderExpandedRow,
  expansion,
  rowDragDrop,
  getRowClass,
  getRowId,
}: DataTableProps<TData>) {
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [rowSelection, setRowSelection] = useState({})
  const [columnOrder, setColumnOrder] = useState<string[]>(() => (tableKey ? getInitialColumnOrder(tableKey) : []))

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: DRAG_ACTIVATION }))

  const isExclusiveRowDrag = !!rowDragDrop?.exclusive
  const exclusiveHiddenColumnIds = rowDragDrop?.exclusiveHiddenColumnIds

  const effectiveColumnVisibility = useMemo(() => {
    if (!isExclusiveRowDrag || !exclusiveHiddenColumnIds?.length) return columnVisibility
    const visibility: VisibilityState = { ...columnVisibility }
    for (const id of exclusiveHiddenColumnIds) visibility[id] = false
    return visibility
  }, [columnVisibility, isExclusiveRowDrag, exclusiveHiddenColumnIds])

  const wasExclusiveRowDragRef = useRef(isExclusiveRowDrag)
  const preExclusiveColumnSizesRef = useRef<Record<string, number> | null>(null)

  const [draggedRow, setDraggedRow] = useState<TData | null>(null)

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const row = readRowPayload<TData>(event.active.data.current)
    setRowDraggingCursor(!!row)
    setDraggedRow(row)
  }, [])

  const handleDragCancel = useCallback(() => {
    setRowDraggingCursor(false)
    setDraggedRow(null)
  }, [])

  useEffect(() => () => setRowDraggingCursor(false), [])

  const currentPage = pagination?.page || 1
  const currentPageSize = pagination?.pageSize || 10

  const [columnSizes, setColumnSizes] = useState<Record<string, number>>({})
  const previousColumnVisibilityRef = useRef<VisibilityState | undefined>(undefined)

  const { totalCount, pageInfo, isLoading, unknownTotalCount } = paginationMeta || {}

  const columnResizeMode: ColumnResizeMode = 'onChange'
  const columnResizeDirection: ColumnResizeDirection = 'ltr'

  const totalPages = useMemo(() => {
    if (unknownTotalCount) {
      return undefined
    }

    return totalCount ? Math.ceil(totalCount / currentPageSize) : 1
  }, [unknownTotalCount, totalCount, currentPageSize])

  const handleSortChange = (field: string) => {
    const existing = (sorting ?? []).find((sc) => sc.field === field)
    if (!existing) {
      onSortChange?.([{ field, direction: OrderDirection.ASC }])
    } else if (existing.direction === OrderDirection.ASC) {
      onSortChange?.([{ field, direction: OrderDirection.DESC }])
    } else {
      onSortChange?.([])
    }
  }

  const scrollRef = useRef<HTMLDivElement>(null)
  const [showLeftFade, setShowLeftFade] = useState(false)
  const [showRightFade, setShowRightFade] = useState(false)
  const [horizontalScrollbarHeight, setHorizontalScrollbarHeight] = useState(0)
  const [hasVerticalScroll, setHasVerticalScroll] = useState(false)
  const [verticalScrollbarWidth, setVerticalScrollbarWidth] = useState(0)
  const [containerWidth, setContainerWidth] = useState(0)
  const viewportVars: Record<string, string> = containerWidth > 0 ? { '--data-table-viewport-width': `${containerWidth}px` } : {}

  const checkScroll = () => {
    const scrollRefElement = scrollRef.current
    if (!scrollRefElement) return
    const { scrollLeft, scrollWidth, clientWidth, scrollHeight, clientHeight, offsetHeight, offsetWidth } = scrollRefElement
    const height = offsetHeight - clientHeight
    setHorizontalScrollbarHeight(height)
    setHasVerticalScroll(scrollHeight > clientHeight)
    setVerticalScrollbarWidth(offsetWidth - clientWidth)

    const difference = 1
    setShowLeftFade(scrollLeft > 0)
    setShowRightFade(scrollLeft + clientWidth < scrollWidth - difference)
  }

  useEffect(() => {
    const scrollRefElement = scrollRef.current
    if (!scrollRefElement) return

    checkScroll()
    scrollRefElement.addEventListener('scroll', checkScroll)
    window.addEventListener('resize', checkScroll)

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = entry.contentRect.width
        setContainerWidth((prev) => (Math.abs(prev - width) > 0.5 ? width : prev))
      }
      checkScroll()
    })
    ro.observe(scrollRefElement)

    return () => {
      scrollRefElement.removeEventListener('scroll', checkScroll)
      window.removeEventListener('resize', checkScroll)
      ro.disconnect()
    }
  }, [effectiveColumnVisibility, pageInfo])

  const enhancedColumns = useMemo(() => {
    const withAutoMinSize = columns.map((col) => {
      if (col.minSize != null) return col
      const hasSortField = sortFields?.some((sf) => normalizeKey(sf.key) === normalizeKey(resolveColumnId(col))) ?? false
      const autoMinSize = calcHeaderTextMinSize(col.header, hasSortField)
      if (autoMinSize == null) return col
      return { ...col, minSize: autoMinSize }
    })
    return sortPinnedColumns(withAutoMinSize, resolveColumnId)
  }, [columns, sortFields])

  const fixedMaxColumns = useMemo(() => new Set(enhancedColumns.filter((col) => col.maxSize != null).map(resolveColumnId)), [enhancedColumns])
  const columnIdsKey = useMemo(() => enhancedColumns.map(resolveColumnId).join('\u0000'), [enhancedColumns])
  const previousColumnIdsKeyRef = useRef(columnIdsKey)

  const effectiveColumnOrder = useMemo(() => reconcileColumnOrder(columnOrder), [columnOrder])

  const tableRef = useRef<TanstackTable<TData> | null>(null)
  const containerWidthRef = useRef(0)
  const columnSizesRef = useRef<Record<string, number>>(columnSizes)

  const getVisibleColumnInfos = useCallback(
    (tbl: TanstackTable<TData>): VisibleColumnInfo[] =>
      tbl.getVisibleLeafColumns().map((col) => ({
        id: col.id,
        defSize: (col.columnDef.size as number) ?? 150,
        minSize: (col.columnDef.minSize as number) ?? DEFAULT_COLUMN_MIN_SIZE,
        maxSize: (col.columnDef.maxSize as number) ?? DEFAULT_COLUMN_MAX_SIZE,
      })),
    [],
  )

  const handleColumnSizingChange: OnChangeFn<ColumnSizingState> = useCallback(
    (updater) => {
      setColumnSizes((prev) => {
        const rawNext = typeof updater === 'function' ? updater(prev) : updater
        const tbl = tableRef.current
        const cw = containerWidthRef.current
        if (!tbl || cw <= 0) return rawNext

        const visibleCols = getVisibleColumnInfos(tbl)
        const clamped = Object.fromEntries(visibleCols.map((col) => [col.id, Math.min(Math.max(rawNext[col.id] ?? col.defSize, col.minSize), col.maxSize)]))
        return redistributeColumnWidths(visibleCols, clamped, cw, fixedMaxColumns)
      })
    },
    [fixedMaxColumns, getVisibleColumnInfos],
  )

  const table = useTable<TableFeatureSet, TData>({
    features: tableFeatureSet,
    data,
    columns: enhancedColumns,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onColumnSizingChange: handleColumnSizingChange,
    getRowCanExpand: () => !!renderExpandedRow,
    ...(expansion && { onExpandedChange: expansion.onExpandedChange, autoResetExpanded: false }),
    ...(getRowId && { getRowId: (row: TData) => getRowId(row) }),
    columnResizeMode,
    columnResizeDirection,
    enableColumnResizing: true,
    manualPagination,
    state: {
      columnFilters,
      columnVisibility: effectiveColumnVisibility,
      columnOrder: effectiveColumnOrder,
      rowSelection,
      columnSizing: columnSizes,
      ...(expansion && { expanded: expansion.expanded }),
      pagination: {
        pageSize: pagination?.pageSize || 10,
        pageIndex: 0,
      },
    },
    defaultColumn: {
      minSize: DEFAULT_COLUMN_MIN_SIZE,
      maxSize: DEFAULT_COLUMN_MAX_SIZE,
    },
  })

  tableRef.current = table
  containerWidthRef.current = containerWidth
  columnSizesRef.current = columnSizes

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    const source = readRowPayload<TData>(active.data.current)
    if (source) {
      setRowDraggingCursor(false)
      setDraggedRow(null)
      const target = readRowPayload<TData>(over?.data.current)
      if (target) rowDragDrop?.onDrop(source, target)
      return
    }

    if (!over || active.id === over.id) return

    const renderedOrder = table.getAllLeafColumns().map((col) => col.id)
    const oldIndex = renderedOrder.indexOf(active.id as string)
    const newIndex = renderedOrder.indexOf(over.id as string)
    if (oldIndex === -1 || newIndex === -1) return

    setColumnOrder(reconcileColumnOrder(arrayMove(renderedOrder, oldIndex, newIndex)))
  }

  useLayoutEffect(() => {
    if (containerWidth <= 0) return
    const visibleCols = getVisibleColumnInfos(table)
    if (visibleCols.length === 0) return

    const exclusiveRowDragChanged = wasExclusiveRowDragRef.current !== isExclusiveRowDrag
    wasExclusiveRowDragRef.current = isExclusiveRowDrag

    if (exclusiveRowDragChanged && isExclusiveRowDrag) {
      preExclusiveColumnSizesRef.current = columnSizesRef.current
    }

    const visibilityChanged = previousColumnVisibilityRef.current !== effectiveColumnVisibility
    previousColumnVisibilityRef.current = effectiveColumnVisibility

    const columnSetChanged = previousColumnIdsKeyRef.current !== columnIdsKey
    previousColumnIdsKeyRef.current = columnIdsKey

    const baseSizing = exclusiveRowDragChanged && !isExclusiveRowDrag ? (preExclusiveColumnSizesRef.current ?? {}) : visibilityChanged || columnSetChanged ? {} : columnSizesRef.current
    const redistributed = redistributeColumnWidths(visibleCols, baseSizing, containerWidth, fixedMaxColumns)

    const changed = visibleCols.some((col) => {
      const prev = columnSizesRef.current[col.id] ?? col.defSize
      const next = redistributed[col.id] ?? col.defSize
      return Math.abs(prev - next) > 0.5
    })

    if (changed) {
      setColumnSizes(redistributed)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerWidth, effectiveColumnVisibility, isExclusiveRowDrag, columnIdsKey])

  const bodyOnRowClick = isExclusiveRowDrag ? undefined : onRowClick
  const bodyRowHref = isExclusiveRowDrag ? undefined : rowHref

  const columnSizingInfo = table.state.columnResizing

  const leftFadeOffset =
    table
      .getVisibleLeafColumns()
      .find((column) => column.id === SELECT_COLUMN_ID)
      ?.getSize() ?? 0

  const columnSizeVars = useMemo(() => {
    const vars: Record<string, string> = {}
    table.getAllLeafColumns().forEach((column) => {
      vars[`--col-${cssVarKey(column.id)}`] = `${column.getSize()}px`
    })
    return vars as CSSProperties
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnSizes])

  const setNewPagination = (newPage: number, query: TPagination['query']) => {
    if (!pagination) {
      return
    }

    const next = { ...pagination, page: newPage, query }
    onPaginationChange?.(next)
  }

  const handlePageSizeChange = (newSize: number) => {
    if (!pagination) {
      return
    }

    const next = {
      ...pagination,
      page: 1,
      pageSize: newSize,
      query: { first: newSize },
    }
    onPaginationChange?.(next)
  }

  const goToFirstPage = () => {
    setNewPagination(1, { first: currentPageSize })
  }

  const goToLastPage = () => {
    if (!pagination || !totalCount) return

    const { page, query } = getLastPage(totalCount, currentPageSize)
    setNewPagination(page, query)
  }

  const handlePageChange = (newPage: number) => {
    if (!pagination) return

    if (newPage === 1) {
      goToFirstPage()
      return
    }

    if (!unknownTotalCount && totalCount && newPage === Math.ceil(totalCount / currentPageSize)) {
      goToLastPage()
      return
    }

    const isForward = newPage > currentPage

    const query = isForward ? { first: currentPageSize, after: pageInfo?.endCursor ?? null } : { last: currentPageSize, before: pageInfo?.startCursor ?? null }
    setNewPagination(newPage, query)
  }

  const hasPageResponse = typeof pageInfo?.hasNextPage === 'boolean'
  const isPastLastPage = currentPage > 1 && hasPageResponse && !loading && !isLoading && (data.length === 0 || (totalPages !== undefined && currentPage > totalPages))

  useEffect(() => {
    if (!isPastLastPage || !pagination) return
    const lastPage = totalCount ? getLastPage(totalCount, pagination.pageSize) : null
    const target = lastPage && lastPage.page > 1 && lastPage.page < pagination.page ? lastPage : { page: 1, query: { first: pagination.pageSize } }
    onPaginationChange?.({ ...pagination, ...target })
  }, [isPastLastPage, pagination, totalCount, onPaginationChange])

  useEffect(() => {
    if (typeof window !== 'undefined' && tableKey && effectiveColumnOrder.length > 0) {
      localStorage.setItem(`${STORAGE_COLUMN_ORDER_KEY_PREFIX}${tableKey}`, JSON.stringify(effectiveColumnOrder))
    }
  }, [effectiveColumnOrder, tableKey])

  return (
    <>
      <div className="relative">
        <div className={cn(`overflow-hidden rounded-lg border bg-background-secondary`, wrapperClass)}>
          {(showFilter || showVisibility) && (
            <div className="flex items-center py-4">
              {showFilter && (
                <Input
                  placeholder="Filter by name..."
                  value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
                  onChange={(event) => table.getColumn('name')?.setFilterValue(event.target.value)}
                  className="max-w-sm"
                />
              )}
              {showVisibility && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button icon={<EyeIcon />} iconPosition="left" variant="outline" size="md" className="ml-auto mr-2">
                      Visibility
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {table
                      .getAllColumns()
                      .filter((column) => column.getCanHide())
                      .map((column, index) => (
                        <DropdownMenuCheckboxItem key={`${column.id}-${index}`} className="capitalize" checked={column.getIsVisible()} onCheckedChange={(value) => column.toggleVisibility(!!value)}>
                          {column.id}
                        </DropdownMenuCheckboxItem>
                      ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          )}

          <div
            data-scrolled-x={showLeftFade || undefined}
            className={cn(isLoading ? 'opacity-50 pointer-events-none transition-opacity duration-300' : 'transition-opacity duration-300', 'group/data-table relative overflow-x-auto')}
          >
            {showLeftFade && (
              <div
                className="absolute top-5 w-6 bg-gradient-to-r from-border to-transparent pointer-events-none z-10"
                style={{ left: leftFadeOffset, bottom: horizontalScrollbarHeight ? `${horizontalScrollbarHeight}px` : '0' }}
              />
            )}
            {showRightFade && (
              <div
                className="absolute right-0 top-5 w-6 bg-gradient-to-l from-border to-transparent pointer-events-none z-10"
                style={{ bottom: horizontalScrollbarHeight ? `${horizontalScrollbarHeight}px` : '0', right: hasVerticalScroll ? `${verticalScrollbarWidth}px` : '0' }}
              />
            )}
            <DndContext sensors={sensors} collisionDetection={tableCollisionDetection} onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragCancel={handleDragCancel}>
              <Table
                ref={scrollRef}
                variant="data"
                aria-busy={loading || isLoading || undefined}
                stickyHeader={stickyHeader}
                stickyDialogHeader={stickyDialogHeader}
                style={{
                  ...columnSizeVars,
                  ...viewportVars,
                  width: containerWidth > 0 ? Math.max(containerWidth, table.getTotalSize()) : undefined,
                }}
              >
                <TableHeader variant="data">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <SortableContext key={headerGroup.id} items={headerGroup.headers.map((h) => h.column.id)} strategy={horizontalListSortingStrategy}>
                      <TableRow variant="data" key={headerGroup.id}>
                        {headerGroup.headers.map((header, index) => {
                          const sortField = sortFields?.find((sf) => normalizeKey(sf.key) === normalizeKey(header.column.id))
                          const columnDirection = sorting?.find((sc) => sc.field === sortField?.key)?.direction || undefined
                          return (
                            <SortableHeaderCell
                              key={header.id}
                              header={header}
                              sortField={sortField}
                              sorting={columnDirection}
                              handleSortChange={handleSortChange}
                              isLastHeader={index >= headerGroup.headers.length - 1}
                            />
                          )
                        })}
                      </TableRow>
                    </SortableContext>
                  ))}
                </TableHeader>
                {columnSizingInfo.isResizingColumn ? (
                  <MemoizedDataTableBody
                    table={table}
                    getRowClass={getRowClass}
                    onRowClick={bodyOnRowClick}
                    rowHref={bodyRowHref}
                    loading={loading}
                    noDataMarkup={noDataMarkup}
                    noResultsText={noResultsText}
                    renderExpandedRow={renderExpandedRow}
                    rowDragDrop={rowDragDrop}
                  />
                ) : (
                  <DataTableBodyContent
                    table={table}
                    getRowClass={getRowClass}
                    onRowClick={bodyOnRowClick}
                    rowHref={bodyRowHref}
                    loading={loading}
                    noDataMarkup={noDataMarkup}
                    noResultsText={noResultsText}
                    renderExpandedRow={renderExpandedRow}
                    rowDragDrop={rowDragDrop}
                  />
                )}
              </Table>
              {rowDragDrop && (
                <DragOverlay dropAnimation={null} modifiers={ROW_DRAG_OVERLAY_MODIFIERS} style={ROW_DRAG_OVERLAY_STYLE}>
                  {draggedRow && (
                    <div className="pointer-events-none flex max-w-xs items-center gap-2 rounded-md border bg-popover px-3 py-2 shadow-popover">
                      <GripVertical size={14} className="shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="truncate text-sm">{rowDragDrop.getRowLabel(draggedRow)}</p>
                        {rowDragDrop.dropHint && <p className="truncate text-xs text-muted-foreground">{rowDragDrop.dropHint}</p>}
                      </div>
                    </div>
                  )}
                </DragOverlay>
              )}
            </DndContext>
          </div>
          {footer}
        </div>
      </div>
      {pagination && (
        <div className={isLoading ? 'opacity-50 pointer-events-none transition-opacity duration-300' : 'transition-opacity duration-300'}>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={currentPageSize}
            pageSizeOptions={pageSizeOptions}
            hasNextPage={pageInfo?.hasNextPage}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      )}
    </>
  )
}

interface NoDataProps<TData extends RowData> {
  loading: boolean
  columns: Column<TData>[]
  noDataMarkup?: React.ReactElement
  noResultsText: string
}

type DataRowProps<TData extends RowData> = {
  row: Row<TData>
  className?: string
  isExpanded?: boolean
  onRowClick?: (rowData: TData) => void
  rowHref?: (rowData: TData) => string
  cssVarKey: (id: string) => string
  columns: readonly ColumnDef<TData>[]
  visibleColumnsKey: string
  renderExpandedRow?: (row: Row<TData>) => React.ReactNode
  rowDragDrop?: RowDragDropConfig<TData>
}

type RowDragState = {
  setRef: (node: HTMLTableRowElement | null) => void
  rowProps: React.HTMLAttributes<HTMLTableRowElement>
  isExclusive: boolean
  isDragging: boolean
  isOver: boolean
}

type DataRowContentProps<TData extends RowData> = DataRowProps<TData> & { dragState?: RowDragState }

const DataRowContent = memo(function DataRowContent<TData extends RowData>({
  row,
  className,
  isExpanded = false,
  onRowClick,
  rowHref,
  cssVarKey,
  renderExpandedRow,
  dragState,
}: DataRowContentProps<TData>) {
  const router = useRouter()
  const href = rowHref?.(row.original)
  const isClickable = !!(onRowClick || href)

  const isInsideRow = (e: React.MouseEvent<HTMLTableRowElement>) => e.target instanceof Node && e.currentTarget.contains(e.target)

  const handleClick = (e: React.MouseEvent<HTMLTableRowElement>) => {
    if (!isInsideRow(e)) {
      return
    }
    if (href && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      window.open(href, '_blank', 'noopener')
      return
    }
    if (onRowClick) {
      onRowClick(row.original)
    } else if (href) {
      router.push(href)
    }
  }

  const handleAuxClick = (e: React.MouseEvent<HTMLTableRowElement>) => {
    if (!isInsideRow(e)) {
      return
    }
    if (href && e.button === 1) {
      e.preventDefault()
      window.open(href, '_blank', 'noopener')
    }
  }

  const visibleCells = row.getVisibleCells()

  return (
    <>
      <TableRow
        variant="data"
        ref={dragState?.setRef}
        {...dragState?.rowProps}
        onClick={isClickable ? handleClick : undefined}
        onAuxClick={href ? handleAuxClick : undefined}
        className={cn(
          className,
          'even:bg-transparent!',
          row.index % 2 === 1 && 'bg-table-secondary',
          'hover:bg-table-row-bg-hover',
          isClickable && 'cursor-pointer',
          dragState?.isExclusive && 'cursor-grab active:cursor-grabbing [&_a]:pointer-events-none [&_button]:pointer-events-none',
          dragState?.isDragging && 'opacity-40',
          dragState?.isOver && 'bg-primary-muted! even:bg-primary-muted! outline-2 -outline-offset-2 outline-primary',
        )}
        data-state={row.getIsSelected() && 'selected'}
      >
        {visibleCells.map((cell) => {
          const widthVar = `var(--col-${cssVarKey(cell.column.id)})`
          return (
            <TableCell
              variant="data"
              key={cell.id}
              className={cn('truncate [&_svg]:shrink-0', cell.column.id === SELECT_COLUMN_ID && STICKY_SELECT_CELL_CLASS, (cell.column.columnDef.meta as CustomColumnDef<TData>['meta'])?.className)}
              style={{ width: widthVar, minWidth: widthVar, maxWidth: widthVar }}
            >
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </TableCell>
          )
        })}
      </TableRow>
      {renderExpandedRow && isExpanded && (
        <TableRow variant="data" data-expanded-row="true" className="bg-transparent! hover:bg-transparent! even:bg-transparent!">
          <TableCell variant="data" colSpan={visibleCells.length || 1} className="p-0">
            {renderExpandedRow(row)}
          </TableCell>
        </TableRow>
      )}
    </>
  )
}) as <TData extends RowData>(props: DataRowContentProps<TData>) => React.ReactElement

const DraggableDataRow = <TData extends RowData>({ rowDragDrop, ...props }: DataRowProps<TData> & { rowDragDrop: RowDragDropConfig<TData> }) => {
  const record = props.row.original
  const dragId = `${ROW_DRAG_ID_PREFIX}${rowDragDrop.getRowId(record)}`
  const payload = useMemo(() => ({ type: ROW_DRAG_TYPE, row: record }), [record])

  const { listeners, setNodeRef: setDragNodeRef, isDragging } = useDraggable({ id: dragId, data: payload })
  const { setNodeRef: setDropNodeRef, isOver } = useDroppable({ id: dragId, data: payload })

  const setRef = useCallback(
    (node: HTMLTableRowElement | null) => {
      setDragNodeRef(node)
      setDropNodeRef(node)
    },
    [setDragNodeRef, setDropNodeRef],
  )

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLTableRowElement>) => {
      if (e.target instanceof Element && e.target.closest(ROW_DRAG_IGNORED_TARGETS)) return
      listeners?.onPointerDown?.(e)
    },
    [listeners],
  )

  const { exclusive } = rowDragDrop

  const dragState = useMemo(
    () => ({ setRef, rowProps: exclusive ? { onPointerDown: handlePointerDown } : {}, isExclusive: !!exclusive, isDragging, isOver }),
    [setRef, handlePointerDown, exclusive, isDragging, isOver],
  )

  return <DataRowContent {...props} dragState={dragState} />
}

const DataRow = memo(function DataRow<TData extends RowData>({ rowDragDrop, ...props }: DataRowProps<TData>) {
  if (!rowDragDrop) return <DataRowContent {...props} />
  return <DraggableDataRow {...props} rowDragDrop={rowDragDrop} />
}) as <TData extends RowData>(props: DataRowProps<TData>) => React.ReactElement

const NoData = <TData extends RowData>({ loading, columns, noDataMarkup, noResultsText }: NoDataProps<TData>) => {
  const visibleCols = columns.filter((col) => col.getIsVisible())

  if (loading) {
    return (
      <>
        {Array.from({ length: 4 }).map((_, rowIndex) => (
          <TableRow key={rowIndex} variant="data">
            {visibleCols.map((col, colIndex) => (
              <TableCell key={colIndex} variant="data">
                <div className="animate-custom-pulse bg-muted-foreground/20 rounded-lg h-2.5 w-full" style={{ width: `${col.getSize()}px` }} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </>
    )
  }

  return (
    <TableRow variant="data">
      <TableCell variant="data" colSpan={visibleCols.length || 100} className="p-0">
        <div className="sticky left-0 w-[var(--data-table-viewport-width,100%)]">
          {noDataMarkup ? noDataMarkup : <div className="flex items-center justify-center w-full h-full p-5">{noResultsText}</div>}
        </div>
      </TableCell>
    </TableRow>
  )
}

interface DataTableBodyContentProps<TData extends RowData> {
  getRowClass?: (row: TData) => string | undefined
  table: TanstackTable<TData>
  onRowClick?: (rowData: TData) => void
  rowHref?: (rowData: TData) => string
  loading: boolean
  noDataMarkup?: ReactElement
  noResultsText: string
  renderExpandedRow?: (row: Row<TData>) => React.ReactNode
  rowDragDrop?: RowDragDropConfig<TData>
}

function DataTableBodyContent<TData extends RowData>({
  table,
  getRowClass,
  onRowClick,
  rowHref,
  loading,
  noDataMarkup,
  noResultsText,
  renderExpandedRow,
  rowDragDrop,
}: DataTableBodyContentProps<TData>) {
  const visibleColumnsKey = table
    .getVisibleLeafColumns()
    .map((column) => column.id)
    .join(',')
  return (
    <TableBody variant="data">
      {table.getRowModel().rows?.length ? (
        table
          .getRowModel()
          .rows.map((row) => (
            <DataRow
              key={row.id}
              className={getRowClass?.(row.original)}
              row={row}
              isExpanded={row.getIsExpanded()}
              onRowClick={onRowClick}
              rowHref={rowHref}
              cssVarKey={cssVarKey}
              columns={table.options.columns}
              visibleColumnsKey={visibleColumnsKey}
              renderExpandedRow={renderExpandedRow}
              rowDragDrop={rowDragDrop}
            />
          ))
      ) : (
        <NoData loading={loading} columns={table.getAllLeafColumns()} noDataMarkup={noDataMarkup} noResultsText={noResultsText} />
      )}
    </TableBody>
  )
}

const MemoizedDataTableBody = memo(DataTableBodyContent, (prev, next) => {
  return (
    prev.table.options.data === next.table.options.data &&
    prev.table.state.columnOrder === next.table.state.columnOrder &&
    prev.table.state.columnVisibility === next.table.state.columnVisibility &&
    prev.renderExpandedRow === next.renderExpandedRow &&
    prev.rowDragDrop === next.rowDragDrop &&
    prev.onRowClick === next.onRowClick &&
    prev.getRowClass === next.getRowClass &&
    prev.rowHref === next.rowHref
  )
}) as typeof DataTableBodyContent
