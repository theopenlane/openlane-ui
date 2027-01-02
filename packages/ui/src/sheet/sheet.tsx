'use client'

import * as React from 'react'
import * as SheetPrimitive from '@radix-ui/react-dialog'
import { cn } from '../../lib/utils'
import { guardInteractOutside } from '../../lib/dismissable-outside'
import { PINNED_PANEL_WIDTH, PINNED_PANEL_WIDTH_VAR } from '../../lib/pinned-panel'

type TSheetHandoff = {
  role: 'loading' | 'loaded'
  entrance: React.RefObject<{ startedAt: number } | null>
}

const SheetHandoffContext = React.createContext<TSheetHandoff | null>(null)

type TSheetHandoffProps = {
  fallback: React.ReactNode
  children: React.ReactNode
}

function SheetHandoff({ fallback, children }: TSheetHandoffProps) {
  const entrance = React.useRef<{ startedAt: number } | null>(null)
  const loading = React.useMemo<TSheetHandoff>(() => ({ role: 'loading', entrance }), [])
  const loaded = React.useMemo<TSheetHandoff>(() => ({ role: 'loaded', entrance }), [])

  return (
    <React.Suspense fallback={<SheetHandoffContext value={loading}>{fallback}</SheetHandoffContext>}>
      <SheetHandoffContext value={loaded}>{children}</SheetHandoffContext>
    </React.Suspense>
  )
}

const ENTER_DELAY_CLASS_NAME = 'data-[state=open]:[--tw-animation-delay:var(--sheet-enter-delay,0s)]'

const useSheetEntrance = (ref?: React.Ref<HTMLDivElement>) => {
  const handoff = React.use(SheetHandoffContext)
  const elementRef = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(ref, () => elementRef.current!, [])

  const attachRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      elementRef.current = node
      if (!node || !handoff) return

      const { role, entrance } = handoff

      if (role === 'loaded') {
        if (entrance.current) {
          node.style.setProperty('--sheet-enter-delay', `${entrance.current.startedAt - performance.now()}ms`)
        }
        return
      }

      const started = { startedAt: performance.now() }
      entrance.current = started

      return () => {
        setTimeout(() => {
          if (entrance.current === started) entrance.current = null
        }, 0)
      }
    },
    [handoff],
  )

  return { elementRef, attachRef }
}

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({ ...props }: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({ className, ref, ...props }: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  const { attachRef } = useSheetEntrance(ref)

  return (
    <SheetPrimitive.Overlay
      ref={attachRef}
      data-slot="sheet-overlay"
      className={cn(
        ENTER_DELAY_CLASS_NAME,
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50',
        className,
      )}
      {...props}
    />
  )
}

type TSheetContentProps = {
  minWidth?: number | string
  initialWidth?: number | string
  resizable?: boolean
  header?: React.ReactNode
  footer?: React.ReactNode
  edge?: React.ReactNode
  /** render the dimming backdrop; disable for non-modal drawers that leave the page interactive */
  overlay?: boolean
  overlayClassName?: string
  reserveWidth?: boolean
}

function SheetContent({
  className,
  children,
  side = 'right',
  minWidth = 400,
  initialWidth = 825,
  resizable = true,
  header,
  footer,
  edge,
  overlay = true,
  overlayClassName,
  reserveWidth = false,
  ref,
  onInteractOutside,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> &
  TSheetContentProps & {
    side?: 'top' | 'right' | 'bottom' | 'left'
  }) {
  const { elementRef: localRef, attachRef } = useSheetEntrance(ref)

  const defaultWidth = typeof initialWidth === 'number' ? `${initialWidth}px` : initialWidth
  const [width, setWidth] = React.useState<string | undefined>(defaultWidth)
  const isResizing = React.useRef(false)

  const resizeOriginX = React.useRef(0)

  React.useEffect(() => {
    if (!resizable) return
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing.current) {
        return
      }

      const x = e.clientX
      let newWidth = side === 'right' ? resizeOriginX.current - x : x - resizeOriginX.current
      if (typeof minWidth === 'number' && newWidth < minWidth) {
        newWidth = minWidth
      }
      setWidth(`${newWidth}px`)
    }
    const handleMouseUp = () => {
      isResizing.current = false
    }
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [resizable, side, minWidth])

  React.useLayoutEffect(() => {
    if (!reserveWidth || !width) return
    const root = document.documentElement
    root.style.setProperty(PINNED_PANEL_WIDTH_VAR, width)
    return () => {
      root.style.removeProperty(PINNED_PANEL_WIDTH_VAR)
    }
  }, [reserveWidth, width])

  const onMouseDown = () => {
    if (!resizable) return
    const bounds = localRef.current?.getBoundingClientRect()
    if (!bounds) return
    resizeOriginX.current = side === 'right' ? bounds.right : bounds.left
    isResizing.current = true
  }

  const focusContentOnOpen = (event: Event) => {
    event.preventDefault()
    localRef.current?.focus({ preventScroll: true })
  }

  const reservedSpace = reserveWidth ? '0px' : PINNED_PANEL_WIDTH
  const maxContentWidth = `calc(100vw - ${reservedSpace}${edge ? ' - 3rem' : ''})`

  return (
    <SheetPortal>
      {overlay && <SheetOverlay className={overlayClassName} style={{ marginRight: reservedSpace }} />}
      <SheetPrimitive.Content
        ref={attachRef}
        style={{
          width,
          marginRight: side === 'right' ? reservedSpace : undefined,
          minWidth: typeof minWidth === 'number' ? `min(${minWidth}px, ${maxContentWidth})` : minWidth,
          maxWidth: maxContentWidth,
        }}
        data-slot="sheet-content"
        className={cn(
          ENTER_DELAY_CLASS_NAME,
          'gap-4 p-[24px] pt-[12px] bg-secondary outline-none data-[state=open]:animate-in data-[state=closed]:animate-out fixed z-50 flex flex-col gap-4 shadow-lg transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-500',
          side === 'right' && 'data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 h-full w-3/4 border-l ',
          side === 'left' && 'data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left inset-y-0 left-0 h-full w-3/4 border-r',
          side === 'top' && 'data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top inset-x-0 top-0 h-auto border-b',
          side === 'bottom' && 'data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom inset-x-0 bottom-0 h-auto border-t',
          className,
        )}
        onInteractOutside={guardInteractOutside(onInteractOutside)}
        onOpenAutoFocus={onOpenAutoFocus ?? focusContentOnOpen}
        {...props}
      >
        <div
          role="presentation"
          onMouseDown={onMouseDown}
          className={cn('absolute top-0 bottom-0 h-full z-10 w-3 bg-transparent', side === 'right' ? '-left-1 cursor-ew-resize' : '-right-1 cursor-ew-resize')}
        />

        {edge && <div className={cn('absolute top-1/2 z-20 -translate-y-1/2', side === 'right' ? 'left-0 -translate-x-full' : 'right-0 translate-x-full')}>{edge}</div>}

        {header && <SheetHeader>{header}</SheetHeader>}

        <div className="flex-1 overflow-y-auto">
          <div className="flex flex-col h-full">{children}</div>
        </div>

        {footer && <SheetFooter className={cn(side === 'right' && 'pr-12')}>{footer}</SheetFooter>}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="sheet-header" className={cn('flex flex-col', className)} {...props} />
}

function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="sheet-footer" className={cn('flex shrink-0 flex-row items-center justify-end gap-2 border-t pt-3', className)} {...props} />
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return <SheetPrimitive.Title data-slot="sheet-title" className={cn('text-foreground font-semibold', className)} {...props} />
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return <SheetPrimitive.Description data-slot="sheet-description" className={cn('text-muted-foreground text-sm', className)} {...props} />
}

export { Sheet, SheetHandoff, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetFooter, SheetTitle, SheetDescription }
