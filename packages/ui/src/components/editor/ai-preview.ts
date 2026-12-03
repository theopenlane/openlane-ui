import { AI_PREVIEW_KEY, BaseAIPlugin, withAIBatch } from '@platejs/ai'
import { AIChatPlugin, applyAISuggestions, withoutSuggestionAndComments, withTransient } from '@platejs/ai/react'
import isEqual from 'lodash/isEqual.js'
import { MarkdownPlugin } from '@platejs/markdown'
import { diffToSuggestions, getTransientSuggestionKey } from '@platejs/suggestion'
import { BlockSelectionPlugin } from '@platejs/selection/react'
import { type Descendant, type Path, type TElement, ElementApi, getPluginType, KEYS, NodeApi, PathApi, TextApi } from 'platejs'
import type { PlateEditor } from 'platejs/react'

const withAIMark = (nodes: Descendant[], aiType: string): Descendant[] =>
  nodes.map((node) => (TextApi.isText(node) ? { ...node, [aiType]: true } : { ...node, children: withAIMark(node.children, aiType) }))

export const beginAIInsert = (editor: PlateEditor) => {
  if (!editor.selection) return

  const startPath = editor.selection.focus.path.slice(0, 1)
  const startBlock = editor.children[startPath[0]]
  const startsInEmptyParagraph = startBlock.type === getPluginType(editor, KEYS.p) && NodeApi.string(startBlock).length === 0

  editor.getTransforms(BaseAIPlugin).ai.beginPreview({ originalBlocks: startsInEmptyParagraph ? [startBlock] : [] })
  editor.tf.withoutSaving(() => {
    editor.tf.insertNodes({ children: [{ text: '' }], type: getPluginType(editor, KEYS.aiChat) }, { at: PathApi.next(startPath) })
    if (startsInEmptyParagraph) {
      editor.tf.setNodes({ [AI_PREVIEW_KEY]: true }, { at: startPath })
    }
  })
  editor.setOption(AIChatPlugin, 'streaming', true)
}

export const renderAIInsert = (editor: PlateEditor, content: string) => {
  if (!editor.getOption(AIChatPlugin, 'streaming')) return

  const aiType = getPluginType(editor, KEYS.ai)
  const blocks = editor
    .getApi(MarkdownPlugin)
    .markdown.deserialize(content.replace(/^\s*\n/, '').trimEnd())
    .filter((block) => ElementApi.isElement(block))
    .map((block) => ({ ...block, [AI_PREVIEW_KEY]: true, children: withAIMark(block.children, aiType) }))

  if (blocks.length === 0) return

  editor.tf.withoutSaving(() => {
    editor.tf.withScrolling(() => {
      editor.tf.removeNodes({ at: [], mode: 'highest', match: (node) => ElementApi.isElement(node) && !!node[AI_PREVIEW_KEY] })

      const anchorPath = editor.getApi(AIChatPlugin).aiChat.node({ anchor: true })?.[1]
      if (!anchorPath) return

      editor.tf.insertNodes(blocks, { at: anchorPath, select: true })
      editor.setOption(AIChatPlugin, '_blockPath', [anchorPath[0] + blocks.length - 1])
    })
  })
}

export type AIEditOutcome = 'applied' | 'unchanged' | 'failed'

const hasSuggestion = (nodes: Descendant[]): boolean => nodes.some((node) => !!node[KEYS.suggestion] || (!TextApi.isText(node) && hasSuggestion(node.children)))

const alignToOriginal = (answer: TElement[], original: TElement[]): TElement[] =>
  answer.map((node, index) => (node.type === original[index]?.type ? { ...original[index], ...node, children: node.children } : node))

const getSiblingPaths = (firstPath: Path, count: number): Path[] => Array.from({ length: count - 1 }).reduce<Path[]>((paths) => [...paths, PathApi.next(paths[paths.length - 1])], [firstPath])

const getWholeBlockPaths = (editor: PlateEditor, blocks: TElement[]): Path[] | null => {
  const ids = new Set(blocks.map((block) => block.id))
  const entries = Array.from(editor.api.nodes<TElement>({ at: [], match: (node) => ids.has(node.id) }))
  if (entries.length !== blocks.length || entries.some(([node], index) => !isEqual(node, blocks[index]))) return null

  const paths = entries.map(([, path]) => path)
  return getSiblingPaths(paths[0], paths.length).every((path, index) => PathApi.equals(path, paths[index])) ? paths : null
}

const replaceBlocksWithSuggestions = (editor: PlateEditor, content: string): AIEditOutcome | null => {
  const chatNodes = editor.getOption(AIChatPlugin, 'chatNodes')
  const paths = getWholeBlockPaths(editor, chatNodes)
  if (!paths) return null

  const original = withoutSuggestionAndComments(chatNodes).filter((node) => ElementApi.isElement(node))
  const answer = editor
    .getApi(MarkdownPlugin)
    .markdown.deserialize(content)
    .filter((node) => ElementApi.isElement(node))
  if (answer.length === 0) return 'failed'

  const diff = diffToSuggestions(editor, original, alignToOriginal(answer, original), {
    elementsAreRelated: (element, nextElement) => (element.type === nextElement.type ? null : false),
    ignoreProps: ['id', 'listStart'],
  })
  if (!hasSuggestion(diff)) return 'unchanged'

  const [firstPath] = paths
  const suggestedBlocks = withTransient(diff)

  withAIBatch(
    editor,
    () => {
      editor.tf.withoutNormalizing(() => {
        ;[...paths].reverse().forEach((path) => editor.tf.removeNodes({ at: path }))
        editor.tf.insertNodes(suggestedBlocks, { at: firstPath })
      })
    },
    { split: true },
  )

  const insertedIds = getSiblingPaths(firstPath, suggestedBlocks.length).flatMap((path) => {
    const id = editor.api.node(path)?.[0].id
    return typeof id === 'string' ? [id] : []
  })
  editor.getApi(BlockSelectionPlugin).blockSelection.set(insertedIds)
  return 'applied'
}

const hasTransientSuggestion = (editor: PlateEditor) => editor.api.some({ at: [], match: (node) => !!node[KEYS.suggestion] && !!node[getTransientSuggestionKey()] })

const applyToSelection = (editor: PlateEditor, content: string): AIEditOutcome => {
  const undoCount = editor.history.undos.length
  withAIBatch(editor, () => applyAISuggestions(editor, content), { split: true })
  if (hasTransientSuggestion(editor)) return 'applied'

  if (editor.history.undos.length > undoCount) {
    editor.undo()
    editor.history.redos.pop()
  }
  return 'unchanged'
}

export const applyAIEdit = (editor: PlateEditor, content: string): AIEditOutcome => {
  const { children, selection } = editor
  const undoCount = editor.history.undos.length

  try {
    return replaceBlocksWithSuggestions(editor, content) ?? applyToSelection(editor, content)
  } catch {
    editor.tf.withoutSaving(() => {
      editor.tf.deselect()
      editor.tf.setValue(children)
      if (selection) editor.tf.select(selection)
    })
    editor.history.undos.length = undoCount
    return 'failed'
  }
}
