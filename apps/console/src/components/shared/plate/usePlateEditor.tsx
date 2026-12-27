'use client'
import { useCallback, useMemo } from 'react'
import { useTheme } from 'next-themes'
import { BaseEditorKit } from '@theopenlane/ui/components/editor/editor-base-kit.tsx'
import { EditorStatic } from '@theopenlane/ui/components/ui/editor-static.tsx'
import { ThemeAwareBaseFontBackgroundColorPlugin, ThemeAwareBaseFontColorPlugin } from '@theopenlane/ui/components/editor/plugins/font-base-kit.tsx'
import { createSlateEditor, type Value } from 'platejs'
import { isPlateValueEmpty, trimPlateValue } from './plate-utils'
import { PlateStatic, serializeHtml } from 'platejs/static'

type Detected = 'markdown' | 'html' | 'slate-json' | 'text'

export function detectFormat(input: unknown): Detected {
  if (typeof input !== 'string') return 'text'
  const s = input.trim()

  // Slate JSON
  if (s.startsWith('[')) {
    try {
      const v = JSON.parse(s)
      if (Array.isArray(v) && v.every((n) => n && typeof n === 'object' && 'children' in n)) {
        return 'slate-json'
      }
    } catch {
      // Silent fail - not valid JSON, continue with format detection
    }
  }

  // Quick HTML vs MD heuristics
  // Markdown regex patterns
  const MD_HEADING_RE = /^#{1,6}\s/m
  const MD_ULIST_RE = /^\s{0,3}[-*+]\s+/m
  const MD_OLIST_RE = /^\s{0,3}\d+\.\s+/m
  const MD_CODEBLOCK_RE = /```[\s\S]*?```/m

  // HTML regex patterns
  const HTML_TAGS_RE = /<\/?(?:p|div|span|ul|ol|li|h[1-6]|table|tr|td|a|strong|em|br|hr|img)\b/i
  const HTML_GENERIC_CLOSE_RE = /<\/\w+>/

  function hasMarkdownHeading(str: string): boolean {
    return MD_HEADING_RE.test(str)
  }
  function hasMarkdownUList(str: string): boolean {
    return MD_ULIST_RE.test(str)
  }
  function hasMarkdownOList(str: string): boolean {
    return MD_OLIST_RE.test(str)
  }
  function hasMarkdownCodeBlock(str: string): boolean {
    return MD_CODEBLOCK_RE.test(str)
  }
  function hasHtmlTags(str: string): boolean {
    return HTML_TAGS_RE.test(str)
  }
  function hasHtmlGenericClose(str: string): boolean {
    return HTML_GENERIC_CLOSE_RE.test(str)
  }

  const mdScore = (hasMarkdownHeading(s) ? 1 : 0) + (hasMarkdownUList(s) ? 1 : 0) + (hasMarkdownOList(s) ? 1 : 0) + (hasMarkdownCodeBlock(s) ? 1 : 0)

  const htmlScore = (hasHtmlTags(s) ? 2 : 0) + (hasHtmlGenericClose(s) ? 1 : 0)
  if (mdScore > 0 && htmlScore > 0) return 'markdown'
  if (mdScore >= 2) return 'markdown'
  if (htmlScore >= 2) return 'html'
  if (mdScore === 1) return 'markdown'
  if (htmlScore === 1) return 'html'

  return 'text'
}

const usePlateEditor = () => {
  const { resolvedTheme } = useTheme()
  const themeForRender = resolvedTheme === 'light' || resolvedTheme === 'dark' ? resolvedTheme : undefined

  const convertToHtml = useCallback(async (data: Value | string | null | undefined) => {
    // Converts PlateJs data format into serializable html which we can save in database.
    // Theme is intentionally NOT applied so that serialized HTML preserves the author's literal color.
    if (!data || isPlateValueEmpty(data)) {
      return ''
    }

    // Prefilled text stays a string until the editor loads and turns it into Plate data
    if (typeof data === 'string') {
      return data
    }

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
  }, [])

  // Converts html data into deserializable PlateJs value, and rendering read only static view
  const convertToReadOnly = useCallback(
    (data: string | Value, padding: number = 0, style?: React.CSSProperties) => {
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
    },
    [themeForRender],
  )

  return useMemo(() => ({ convertToHtml, convertToReadOnly }), [convertToHtml, convertToReadOnly])
}

export default usePlateEditor
