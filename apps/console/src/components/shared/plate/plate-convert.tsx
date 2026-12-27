import { memo } from 'react'
import { useTheme } from 'next-themes'
import { BaseEditorKit } from '@theopenlane/ui/components/editor/editor-base-kit.tsx'
import { EditorStatic } from '@theopenlane/ui/components/ui/editor-static.tsx'
import { ThemeAwareBaseFontBackgroundColorPlugin, ThemeAwareBaseFontColorPlugin } from '@theopenlane/ui/components/editor/plugins/font-base-kit.tsx'
import { createSlateEditor, ElementApi, KEYS, NodeApi, type SlateEditor, type TElement, type Value } from 'platejs'
import { PlateStatic, serializeHtml } from 'platejs/static'
import { detectFormat, isPlateValueEmpty } from './plate-utils'

// This file brings in the whole editor. Import it with import() so it stays out of the server's first page load

const deserializeToPlate = (input: string): { editor: SlateEditor; nodes: Value | null } => {
  const editor = createSlateEditor({ plugins: BaseEditorKit })
  const fmt = detectFormat(input)
  const nodes = fmt === 'html' ? editor.api.html?.deserialize?.({ element: input }) : editor.api.markdown?.deserialize?.(input)
  return { editor, nodes: Array.isArray(nodes) && nodes.length > 0 ? (nodes as Value) : null }
}

export const stringToPlateValue = (input: string | null | undefined): Value | null => (input ? deserializeToPlate(input).nodes : null)

const isUntrimmableElement = (editor: SlateEditor, node: TElement): boolean => editor.api.isVoid(node) || node.type === KEYS.codeBlock

const trimEdgeWhitespace = (editor: SlateEditor, block: TElement, side: 'start' | 'end'): void => {
  if (isUntrimmableElement(editor, block)) return
  for (const [node] of NodeApi.descendants(block, { reverse: side === 'end' })) {
    if (ElementApi.isElement(node)) {
      if (isUntrimmableElement(editor, node)) return
      continue
    }
    const trimmedText = side === 'start' ? node.text.replace(/^\s+/, '') : node.text.replace(/\s+$/, '')
    node.text = trimmedText
    if (trimmedText.length > 0) return
  }
}

const pruneEmptyEdgeLeaves = (block: TElement): void => {
  if (block.children.length <= 1) return
  const kept = block.children.filter((child) => ElementApi.isElement(child) || child.text.length > 0)
  if (kept.length > 0) block.children = kept
}

export const trimPlateValue = (value: Value): Value => {
  if (!Array.isArray(value) || value.length === 0) return value
  const editor = createSlateEditor({ plugins: BaseEditorKit })
  let start = 0
  let end = value.length
  while (start < end && isPlateValueEmpty([value[start]])) start++
  while (end > start && isPlateValueEmpty([value[end - 1]])) end--
  const trimmed = value.slice(start, end)
  if (trimmed.length === 0) return trimmed
  const lastIndex = trimmed.length - 1
  trimmed[0] = structuredClone(trimmed[0])
  if (lastIndex > 0) trimmed[lastIndex] = structuredClone(trimmed[lastIndex])
  trimEdgeWhitespace(editor, trimmed[0], 'start')
  trimEdgeWhitespace(editor, trimmed[lastIndex], 'end')
  pruneEmptyEdgeLeaves(trimmed[0])
  pruneEmptyEdgeLeaves(trimmed[lastIndex])
  return trimmed
}

// Converts PlateJs data format into serializable html which we can save in database.
// Theme is intentionally NOT applied so that serialized HTML preserves the author's literal color.
export const plateValueToHtml = async (data: Value) => {
  const trimmed = trimPlateValue(data)

  const editor = createSlateEditor({
    plugins: BaseEditorKit,
    value: trimmed,
  })

  const fmt = detectFormat(trimmed)

  switch (fmt) {
    case 'markdown':
      return editor.api.markdown?.serialize?.()
    default:
      return await serializeHtml(editor, {
        editorComponent: EditorStatic,
        stripClassNames: false,
        stripDataAttributes: false,
      })
  }
}

export type TPlateReadOnlyProps = {
  data: string | Value
  padding?: number
  style?: React.CSSProperties
}

// Converts html data into deserializable PlateJs value, and rendering read only static view
export const PlateReadOnly = memo(function PlateReadOnly({ data, padding = 0, style }: TPlateReadOnlyProps) {
  const { resolvedTheme } = useTheme()
  const themeForRender = resolvedTheme === 'light' || resolvedTheme === 'dark' ? resolvedTheme : undefined

  const editor = createSlateEditor({
    plugins: [...BaseEditorKit],
  })
  if (themeForRender) {
    editor.setOption(ThemeAwareBaseFontColorPlugin, 'theme', themeForRender)
    editor.setOption(ThemeAwareBaseFontBackgroundColorPlugin, 'theme', themeForRender)
  }
  const finalStyle = style ? style : { padding }

  const fmt = detectFormat(data)
  let nodes

  if (Array.isArray(data)) {
    // Check if the array contains raw markdown text in basic nodes
    const extractedText = data
      .map((node: Record<string, unknown>) => {
        const children = node.children as Array<{ text?: string }> | undefined
        if (children) {
          return children.map((child) => child.text ?? '').join('')
        }
        return (node as { text?: string }).text ?? ''
      })
      .join('\n')

    const textFormat = detectFormat(extractedText)
    if (textFormat === 'markdown') {
      nodes = editor.api.markdown?.deserialize?.(extractedText)
    } else {
      editor.children = data
      return <PlateStatic editor={editor} style={finalStyle} className="plate-static" />
    }
  } else if (fmt === 'html') {
    nodes = editor.api.html?.deserialize?.({ element: data })
  } else {
    nodes = editor.api.markdown?.deserialize?.(data)
  }

  editor.children = nodes as Value

  return <PlateStatic editor={editor} style={finalStyle} className="plate-static" />
})
