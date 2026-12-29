'use client'
import { useEffect } from 'react'
import dynamic from 'next/dynamic'
import { type Value } from 'platejs'
import { isPlateValueEmpty } from './plate-utils'
import type { TPlateReadOnlyProps } from './plate-convert'

export const loadConverter = () =>
  import('./plate-convert').catch(() => {
    throw new Error('Part of this page could not load. Copy any unsaved changes, then reload the page and try again.')
  })

const ReadOnlyLoadFailed = () => <span className="text-sm text-muted-foreground">This text could not load. Reload the page to see it.</span>

const LazyPlateReadOnly = dynamic<TPlateReadOnlyProps>(
  () =>
    loadConverter()
      .then((mod): React.ComponentType<TPlateReadOnlyProps> => mod.PlateReadOnly)
      .catch(() => ReadOnlyLoadFailed),
  { ssr: false },
)

const convertToHtml = async (data: Value | string | null | undefined) => {
  if (!data || isPlateValueEmpty(data)) return ''
  // Prefilled text stays a string until the editor loads and turns it into Plate data
  if (typeof data === 'string') return data
  const { plateValueToHtml } = await loadConverter()
  return plateValueToHtml(data)
}

const convertToReadOnly = (data: string | Value, padding: number = 0, style?: React.CSSProperties) => <LazyPlateReadOnly data={data} padding={padding} style={style} />

const converter = { convertToHtml, convertToReadOnly }

const usePlateEditor = () => {
  // Fetch the converter early so text appears with its data and saving does not wait on a download
  useEffect(() => {
    loadConverter().catch(() => undefined)
  }, [])

  return converter
}

export default usePlateEditor
