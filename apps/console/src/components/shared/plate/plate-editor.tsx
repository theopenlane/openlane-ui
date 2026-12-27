'use client'

import React, { createContext, use } from 'react'
import dynamic from 'next/dynamic'
import Skeleton from '@/components/shared/skeleton/skeleton'
import type { TPlateEditorProps } from './plate-editor-content'

export type { PlateEditorRef, TPlateEditorProps } from './plate-editor-content'

const COMPACT_HEIGHT = 40
const DEFAULT_HEIGHT = 300

const PlaceholderHeightContext = createContext(DEFAULT_HEIGHT)

const EditorLoading = () => <Skeleton height={use(PlaceholderHeightContext)} className="w-full rounded-md" />

const EditorLoadFailed = () => (
  <p role="alert" className="text-sm text-destructive">
    The editor could not load. Save any other changes, then reload the page.
  </p>
)

// The editor is several megabytes, so it loads in the browser when first shown and never on the server
const LazyPlateEditor = dynamic<TPlateEditorProps>(() => import('./plate-editor-content').then((mod): React.ComponentType<TPlateEditorProps> => mod.default).catch(() => EditorLoadFailed), {
  ssr: false,
  loading: EditorLoading,
})

const PlateEditor = (props: TPlateEditorProps) => (
  <PlaceholderHeightContext value={props.readonly || props.styleVariant === 'comment' ? COMPACT_HEIGHT : DEFAULT_HEIGHT}>
    <LazyPlateEditor {...props} />
  </PlaceholderHeightContext>
)

export default React.memo(PlateEditor)
