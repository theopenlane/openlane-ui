import type { Descendant, Value } from 'platejs'
import type usePlateEditor from './usePlateEditor'

// Used by most pages, so nothing here may import the editor. Code that needs it belongs in plate-convert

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

export const plainTextToPlateValue = (input: string | null | undefined): Value => (input ?? '').split(/\r\n?|\n/).map((line) => ({ type: 'p', children: [{ text: line }] }))

// Block and inline types with no text of their own that still count as content
export const VOID_NODE_TYPES: ReadonlySet<string> = new Set([
  'hr',
  'toc',
  'img',
  'video',
  'audio',
  'file',
  'media_embed',
  'placeholder',
  'inline_equation',
  'equation',
  'date',
  'mention',
  'mention_input',
])

export const getNodeText = (node: Descendant): string => {
  if (typeof node.text === 'string') return node.text
  return Array.isArray(node.children) ? node.children.map(getNodeText).join('') : ''
}

const isVoidNode = (node: Descendant): boolean => typeof node.type === 'string' && VOID_NODE_TYPES.has(node.type)

const hasStructure = (node: Descendant): boolean => {
  if (!Array.isArray(node.children)) return false
  return isVoidNode(node) || node.children.some((child) => Array.isArray(child.children))
}

const HTML_SPACE_RE = /&(?:nbsp|#160|#xa0|#65279|#xfeff);/gi
const HTML_TAG_RE = /<\/?([a-z][\w-]*)\b[^>]*>/gi
const PLAIN_HTML_TAGS: ReadonlySet<string> = new Set([
  'p',
  'div',
  'span',
  'br',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'sub',
  'sup',
  'mark',
  'code',
  'kbd',
  'del',
  'ul',
  'ol',
  'li',
])

// Only blank text wrapped in plain tags is empty. Anything unrecognised counts as content, since callers clear empty fields
const isHtmlEmpty = (html: string): boolean => {
  if (html.replace(HTML_TAG_RE, '').replace(HTML_SPACE_RE, ' ').trim() !== '') return false
  if (/data-slate-void|\bslate-column/i.test(html)) return false
  return Array.from(html.matchAll(HTML_TAG_RE)).every(([, tag]) => PLAIN_HTML_TAGS.has(tag.toLowerCase()))
}

export const isPlateValueEmpty = (value: Value | string | undefined | null): boolean => {
  if (!value) return true
  if (typeof value === 'string') return detectFormat(value) === 'html' ? isHtmlEmpty(value) : value.trim() === ''
  return !value.some((node) => getNodeText(node).trim().length > 0 || hasStructure(node))
}

export type TPlateHtmlConverter = Pick<ReturnType<typeof usePlateEditor>, 'convertToHtml'>

export const plateToHtmlOrNull = async (value: Value | string | undefined | null, converter: TPlateHtmlConverter): Promise<string | null> => {
  if (!value || isPlateValueEmpty(value)) {
    return null
  }

  return typeof value === 'string' ? value : converter.convertToHtml(value)
}

// Produces a canonical JSON string for Plate content comparison.
// Strips comment marks and sorts object keys so the result is stable
// regardless of key ordering or comment additions.
export const canonicalizeDetails = (nodes: Value): string => {
  const normalize = (val: unknown): unknown => {
    if (val === null || typeof val !== 'object') return val
    if (Array.isArray(val)) return val.map(normalize)
    const obj = val as Record<string, unknown>
    return Object.keys(obj)
      .filter((k) => k !== 'comment' && k !== 'commentTransient' && !k.startsWith('comment_'))
      .sort()
      .reduce(
        (acc: Record<string, unknown>, k) => {
          acc[k] = normalize(obj[k])
          return acc
        },
        {} as Record<string, unknown>,
      )
  }
  return JSON.stringify(normalize(nodes))
}

export const hasPlaceholderText = (value: Value | string | undefined | null): boolean => {
  if (!value) return false
  const text = typeof value === 'string' ? value : Array.isArray(value) ? value.map(getNodeText).join('') : ''
  return /\{\{.*?\}\}/.test(text)
}

// Wrap template placeholders in a mark for html rendered outside the editor, where the plate decoration cannot reach
export const highlightPlaceholderText = (html: string): string => html.replace(/\{\{[^{}]*\}\}/g, (match) => `<mark class="rounded-xs bg-[var(--color-warning)]/25 text-inherit">${match}</mark>`)
