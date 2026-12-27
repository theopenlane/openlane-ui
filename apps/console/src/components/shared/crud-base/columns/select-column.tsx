import { useMemo } from 'react'
import { type ColumnDef, type Row } from '@theopenlane/ui/table-types'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { SELECT_COLUMN_ID } from '@theopenlane/ui/pinned-columns'
import React from 'react'

function buildSelectColumn<T extends { id: string }>(
  selectedItems: { id: string }[],
  setSelectedItems: React.Dispatch<React.SetStateAction<{ id: string }[]>>,
  isSelectable?: (item: T) => boolean,
): ColumnDef<T> {
  const selectedIds = new Set(selectedItems.map(({ id }) => id))
  const canSelect = (item: T) => (isSelectable ? isSelectable(item) : true)

  return {
    id: SELECT_COLUMN_ID,
    header: ({ table }) => {
      const currentPageItems = table
        .getRowModel()
        .rows.map((row) => row.original)
        .filter(canSelect)
      const allSelected = currentPageItems.length > 0 && currentPageItems.every((item) => selectedIds.has(item.id))

      return (
        <div role="presentation" onClick={(e) => e.stopPropagation()}>
          <Checkbox
            aria-label="Select all rows on this page"
            checked={allSelected}
            onCheckedChange={(checked: boolean) => {
              const newSelections = checked
                ? [...selectedItems.filter((sc) => !currentPageItems.some((c) => c.id === sc.id)), ...currentPageItems.map((c) => ({ id: c.id }))]
                : selectedItems.filter((sc) => !currentPageItems.some((c) => c.id === sc.id))
              setSelectedItems(newSelections)
            }}
          />
        </div>
      )
    },
    cell: ({ row }: { row: Row<T> }) => {
      const item = row.original
      if (!canSelect(item)) {
        return null
      }

      const { id } = item
      const isChecked = selectedIds.has(id)

      return (
        <div role="presentation" onClick={(e) => e.stopPropagation()}>
          <Checkbox
            aria-label="Select row"
            checked={isChecked}
            onCheckedChange={() => {
              setSelectedItems((prev) => {
                const exists = prev.some((c) => c.id === id)
                return exists ? prev.filter((c) => c.id !== id) : [...prev, { id }]
              })
            }}
          />
        </div>
      )
    },
    size: 50,
    minSize: 50,
    maxSize: 50,
    enableSorting: false,
    enableHiding: false,
    enableResizing: false,
  }
}

export function useSelectColumn<T extends { id: string }>(
  selectedItems: { id: string }[],
  setSelectedItems: React.Dispatch<React.SetStateAction<{ id: string }[]>>,
  isSelectable?: (item: T) => boolean,
): ColumnDef<T> {
  return useMemo(() => buildSelectColumn<T>(selectedItems, setSelectedItems, isSelectable), [selectedItems, setSelectedItems, isSelectable])
}

export function createSelectColumn<T extends { id: string }>(
  selectedItems: { id: string }[],
  setSelectedItems: React.Dispatch<React.SetStateAction<{ id: string }[]>>,
  isSelectable?: (item: T) => boolean,
): ColumnDef<T> {
  return buildSelectColumn<T>(selectedItems, setSelectedItems, isSelectable)
}
