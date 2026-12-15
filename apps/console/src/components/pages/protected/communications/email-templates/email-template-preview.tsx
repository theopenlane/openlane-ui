'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@theopenlane/ui/lib/utils'
import { sanitizeHtml, HTML_DOCUMENT_SANITIZE_CONFIG } from '@/lib/html/sanitize-html'
import { Callout } from '@/components/shared/callout/callout'

const MIN_PREVIEW_HEIGHT = 240
const MIN_DESKTOP_WIDTH = 680
const MOBILE_WIDTH = 375

export type EmailPreviewViewport = 'desktop' | 'mobile'

interface EmailTemplatePreviewProps {
  previewHtml: string
  isFetching: boolean
  errorMessage?: string | null
  isCatalogDrift: boolean
  selectedKey: string
  viewport?: EmailPreviewViewport
}

export const EmailTemplatePreview: React.FC<EmailTemplatePreviewProps> = ({ previewHtml, isFetching, errorMessage, isCatalogDrift, selectedKey, viewport = 'desktop' }) => {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const observerRef = useRef<ResizeObserver | null>(null)
  const [frameHeight, setFrameHeight] = useState(MIN_PREVIEW_HEIGHT)
  const [availableWidth, setAvailableWidth] = useState(MIN_DESKTOP_WIDTH)
  const frameWidth = viewport === 'mobile' ? MOBILE_WIDTH : Math.max(availableWidth, MIN_DESKTOP_WIDTH)
  const scale = Math.min(1, availableWidth / frameWidth)

  const observeAvailableWidth = useCallback((element: HTMLDivElement | null) => {
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const sanitizedPreview = useMemo(() => {
    if (!previewHtml) return ''
    return sanitizeHtml(previewHtml, HTML_DOCUMENT_SANITIZE_CONFIG)
  }, [previewHtml])

  const syncFrameHeight = useCallback(() => {
    const root = frameRef.current?.contentDocument?.documentElement
    if (!root) return
    setFrameHeight(Math.max(Math.ceil(root.getBoundingClientRect().height), MIN_PREVIEW_HEIGHT))
  }, [])

  const handleFrameLoad = useCallback(() => {
    observerRef.current?.disconnect()
    const root = frameRef.current?.contentDocument?.documentElement
    if (!root) return
    syncFrameHeight()
    const observer = new ResizeObserver(syncFrameHeight)
    observer.observe(root)
    observerRef.current = observer
  }, [syncFrameHeight])

  useEffect(() => () => observerRef.current?.disconnect(), [])

  if (errorMessage) {
    return (
      <Callout variant="danger" compact>
        Could not render preview: {errorMessage}
      </Callout>
    )
  }

  if (sanitizedPreview) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className={cn('relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border', viewport === 'mobile' ? 'bg-background' : 'bg-white')}>
          {isFetching && (
            <div className="absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-1 text-xs text-muted-foreground shadow-sm">
              <Loader2 size={12} className="animate-spin" />
              Updating
            </div>
          )}
          <div role="region" aria-label="Email template preview" tabIndex={0} className="min-h-0 flex-1 overflow-y-auto">
            <div ref={observeAvailableWidth} className="overflow-hidden">
              <div className="mx-auto overflow-hidden bg-white" style={{ width: frameWidth * scale, height: frameHeight * scale }}>
                <iframe
                  ref={frameRef}
                  srcDoc={sanitizedPreview}
                  title="Email template preview"
                  sandbox="allow-same-origin"
                  onLoad={handleFrameLoad}
                  style={{ width: frameWidth, height: frameHeight, transform: `scale(${scale})` }}
                  className="block origin-top-left"
                />
              </div>
            </div>
          </div>
        </div>
        <p className="mt-2 shrink-0 text-xs text-muted-foreground">Updates as you type. Empty fields use sample values.</p>
      </div>
    )
  }

  if (isCatalogDrift) {
    return (
      <Callout variant="warning" compact>
        This template uses the catalog key <span className="font-mono">{selectedKey}</span>, which is no longer available, so it can&apos;t be previewed.
      </Callout>
    )
  }

  return <p className="text-sm text-muted-foreground">Select a template to preview it.</p>
}
