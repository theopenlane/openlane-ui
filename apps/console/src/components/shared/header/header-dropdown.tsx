'use client'

import React from 'react'
import { Button } from '@theopenlane/ui/button'
import { cn } from '@theopenlane/ui/lib/utils'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@theopenlane/ui/popover'
import { type TElementAnchor } from '@/components/shared/element-anchor/element-anchor'

export type HeaderPanelProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type HeaderDropdownProps = HeaderPanelProps & {
  label: string
  icon: React.ReactNode
  showDot: boolean
  anchor: TElementAnchor
  children: React.ReactNode
}

export const HeaderDropdown = ({ open, onOpenChange, label, icon, showDot, anchor, children }: HeaderDropdownProps) => {
  const dotId = `${anchor.id}-dot`

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="icon"
          className={cn('relative h-7 w-7 gap-0 p-0 [&_svg]:size-5!', open && 'bg-accent text-foreground')}
          aria-label={label}
          aria-describedby={showDot ? dotId : undefined}
          {...anchor}
        >
          {icon}
          {showDot && (
            <span id={dotId} data-testid={dotId} className="absolute bottom-0.75 right-1.25 h-2 w-2 rounded-full bg-orange-500 shadow-sm">
              <span className="sr-only">Unread items</span>
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverAnchor className="absolute bottom-0 right-4" />
      <PopoverContent
        align="end"
        aria-label={label}
        className="flex max-h-[min(70vh,var(--radix-popover-content-available-height))] w-100 max-w-[92vw] flex-col rounded-2xl border bg-popover p-0 shadow-popover"
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}

export const HeaderDropdownTitle = ({ count, children }: { count: number; children: React.ReactNode }) => (
  <div className="flex items-center gap-2">
    <span className="text-md font-semibold">{children}</span>
    {count > 0 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">{count}</span>}
  </div>
)
