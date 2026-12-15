'use client'

import React, { useEffect, useState } from 'react'
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type Announcements, type DragEndEvent, type UniqueIdentifier } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'

interface ReorderContextProps {
  itemIds: string[]
  itemLabel: string
  onMove: (from: number, to: number) => void
  restoreFocus?: boolean
  children: React.ReactNode
}

export const ReorderContext: React.FC<ReorderContextProps> = ({ itemIds, itemLabel, onMove, restoreFocus = true, children }) => {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    if (!isDragging) return
    const keepHostOpen = (event: KeyboardEvent) => {
      if (event.key === 'Escape') event.preventDefault()
    }
    window.addEventListener('keydown', keepHostOpen, true)
    return () => window.removeEventListener('keydown', keepHostOpen, true)
  }, [isDragging])

  const positionOf = (id: UniqueIdentifier) => itemIds.indexOf(String(id)) + 1
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${itemLabel} ${positionOf(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${itemLabel} ${positionOf(active.id)} is over position ${positionOf(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) => (over ? `${itemLabel} ${positionOf(active.id)} was moved to position ${positionOf(over.id)}.` : `${itemLabel} ${positionOf(active.id)} was dropped.`),
    onDragCancel: ({ active }) => `Moving ${itemLabel} ${positionOf(active.id)} was cancelled.`,
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setIsDragging(false)
    if (!over || active.id === over.id) return
    const from = itemIds.indexOf(String(active.id))
    const to = itemIds.indexOf(String(over.id))
    if (from !== -1 && to !== -1) onMove(from, to)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={{ announcements, restoreFocus }}
      onDragStart={() => setIsDragging(true)}
      onDragCancel={() => setIsDragging(false)}
      onDragEnd={handleDragEnd}
    >
      {children}
    </DndContext>
  )
}
