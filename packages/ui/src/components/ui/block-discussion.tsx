'use client'

import * as React from 'react'

import type { PlateElementProps, RenderNodeWrapper } from 'platejs/react'

import { getDraftCommentKey } from '@platejs/comment'
import { CommentPlugin } from '@platejs/comment/react'
import { getTransientSuggestionKey } from '@platejs/suggestion'
import { SuggestionPlugin } from '@platejs/suggestion/react'
import { CheckIcon, MessageSquareTextIcon, MessagesSquareIcon, PencilLineIcon, RotateCcwIcon } from 'lucide-react'
import { type AnyPluginConfig, type NodeEntry, type Path, type TCommentText, type TElement, type TSuggestionText, PathApi, TextApi } from 'platejs'
import { useEditorPlugin, useEditorRef, usePluginOption } from 'platejs/react'

import { Button } from '@theopenlane/ui/components/ui/button.tsx'
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@theopenlane/ui/components/ui/popover.tsx'
import { commentPlugin, getCommentLeafIds } from '@theopenlane/ui/components/editor/plugins/comment-kit.tsx'
import { type TDiscussion, discussionPlugin } from '@theopenlane/ui/components/editor/plugins/discussion-kit.tsx'
import { suggestionPlugin } from '@theopenlane/ui/components/editor/plugins/suggestion-kit.tsx'

import { BlockSuggestionCard, isResolvedSuggestion, useResolveSuggestion } from './block-suggestion'
import { Comment, CommentCreateForm, useCanManageDiscussionComment, useSetDiscussionResolved } from './comment'

export const BlockDiscussion: RenderNodeWrapper<AnyPluginConfig> = (props) => {
  const { editor, element } = props

  const commentsApi = editor.getApi(CommentPlugin).comment
  const blockPath = editor.api.findPath(element)

  // avoid duplicate in table or column
  if (!blockPath || blockPath.length > 1) return

  const draftCommentNode = commentsApi.node({ at: blockPath, isDraft: true })

  const commentNodes = [...commentsApi.nodes({ at: blockPath })]

  const suggestionNodes = [...editor.getApi(SuggestionPlugin).suggestion.nodes({ at: blockPath })].filter(([node]) => !node[getTransientSuggestionKey()])

  if (commentNodes.length === 0 && suggestionNodes.length === 0 && !draftCommentNode) {
    return
  }

  return (props) => <BlockCommentContent blockPath={blockPath} commentNodes={commentNodes} draftCommentNode={draftCommentNode} suggestionNodes={suggestionNodes} {...props} />
}

const BlockCommentContent = ({
  blockPath,
  children,
  commentNodes,
  draftCommentNode,
  suggestionNodes,
}: PlateElementProps & {
  blockPath: Path
  commentNodes: NodeEntry<TCommentText>[]
  draftCommentNode: NodeEntry<TCommentText> | undefined
  suggestionNodes: NodeEntry<TElement | TSuggestionText>[]
}) => {
  const editor = useEditorRef()

  const resolvedSuggestions = useResolveSuggestion(suggestionNodes, blockPath)

  const resolvedDiscussions = useResolvedDiscussion(commentNodes, blockPath)

  const suggestionsCount = resolvedSuggestions.length
  const discussionsCount = resolvedDiscussions.length
  const totalCount = suggestionsCount + discussionsCount

  const activeSuggestionId = usePluginOption(suggestionPlugin, 'activeId')
  const activeSuggestion = activeSuggestionId && resolvedSuggestions.find((s) => s.suggestionId === activeSuggestionId)

  const commentingBlock = usePluginOption(commentPlugin, 'commentingBlock')
  const shownIds = usePluginOption(commentPlugin, 'shownIds')
  const activeCommentId = usePluginOption(commentPlugin, 'activeId')
  const isCommenting = activeCommentId === getDraftCommentKey()
  const activeDiscussion = activeCommentId && resolvedDiscussions.find((d) => d.id === activeCommentId)

  const noneActive = !activeSuggestion && !activeDiscussion

  const sortedMergedData = [...resolvedDiscussions, ...resolvedSuggestions].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

  const selected = resolvedDiscussions.some((d) => d.id === activeCommentId) || resolvedSuggestions.some((s) => s.suggestionId === activeSuggestionId)

  const [_open, setOpen] = React.useState(selected)

  // in some cases, we may comment the multiple blocks
  const commentingCurrent = !!commentingBlock && PathApi.equals(blockPath, commentingBlock)

  const open = _open || selected || (isCommenting && !!draftCommentNode && commentingCurrent)

  const [anchorElement, setAnchorElement] = React.useState<HTMLElement | null>(null)

  React.useLayoutEffect(() => {
    let activeNode: NodeEntry | undefined

    if (activeSuggestion) {
      activeNode = suggestionNodes.find(([node]) => TextApi.isText(node) && editor.getApi(SuggestionPlugin).suggestion.nodeId(node) === activeSuggestion.suggestionId)
    }

    if (activeCommentId) {
      if (activeCommentId === getDraftCommentKey()) {
        activeNode = draftCommentNode
      } else {
        activeNode = commentNodes.find(([node]) => getCommentLeafIds(node, shownIds).currentId === activeCommentId)
      }
    }

    setAnchorElement(activeNode ? (editor.api.toDOMNode(activeNode[0]) ?? null) : null)
  }, [activeSuggestion, activeCommentId, editor, suggestionNodes, draftCommentNode, commentNodes, shownIds])

  if (suggestionsCount + resolvedDiscussions.length === 0 && !draftCommentNode) return <div className="w-full">{children}</div>

  return (
    <div className="flex w-full justify-between">
      <Popover
        open={open}
        onOpenChange={(_open_) => {
          if (!_open_ && isCommenting) {
            editor.getTransforms(commentPlugin).comment.discardDraft()
          }
          setOpen(_open_)
        }}
      >
        <div className="w-full">{children}</div>
        {anchorElement && <PopoverAnchor asChild className="w-full" virtualRef={{ current: anchorElement }} />}

        <PopoverContent
          className="max-h-[min(50dvh,calc(-24px+var(--radix-popper-available-height)))] w-[380px] max-w-[calc(100vw-24px)] min-w-[130px] overflow-y-auto p-0 data-[state=closed]:opacity-0"
          onCloseAutoFocus={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => e.preventDefault()}
          align="center"
          side="bottom"
        >
          {isCommenting ? (
            <CommentCreateForm className="p-4" focusOnMount />
          ) : (
            <React.Fragment>
              {noneActive ? (
                sortedMergedData.map((item, index) =>
                  isResolvedSuggestion(item) ? (
                    <BlockSuggestionCard key={item.suggestionId} idx={index} isLast={index === sortedMergedData.length - 1} suggestion={item} />
                  ) : (
                    <BlockComment key={item.id} discussion={item} isLast={index === sortedMergedData.length - 1} />
                  ),
                )
              ) : (
                <React.Fragment>
                  {activeSuggestion && <BlockSuggestionCard key={activeSuggestion.suggestionId} idx={0} isLast={true} suggestion={activeSuggestion} />}

                  {activeDiscussion && <BlockComment discussion={activeDiscussion} isLast={true} />}
                </React.Fragment>
              )}
            </React.Fragment>
          )}
        </PopoverContent>

        {totalCount > 0 && (
          <div className="relative left-0 size-0 select-none">
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                className="mt-1 ml-1 flex h-6 gap-1 !px-1.5 py-0 text-muted-foreground/80 hover:text-muted-foreground/80 data-[active=true]:bg-muted"
                data-active={open}
                contentEditable={false}
              >
                {suggestionsCount > 0 && discussionsCount === 0 && <PencilLineIcon className="size-4 shrink-0" />}

                {suggestionsCount === 0 && discussionsCount > 0 && <MessageSquareTextIcon className="size-4 shrink-0" />}

                {suggestionsCount > 0 && discussionsCount > 0 && <MessagesSquareIcon className="size-4 shrink-0" />}

                <span className="text-xs font-semibold">{totalCount}</span>
              </Button>
            </PopoverTrigger>
          </div>
        )}
      </Popover>
    </div>
  )
}

function BlockComment({ discussion, isLast }: { discussion: TDiscussion; isLast: boolean }) {
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const { setDiscussionResolved, isPending: isReopening } = useSetDiscussionResolved()
  const canReopen = useCanManageDiscussionComment(discussion.comments[0]?.userId)

  return (
    <React.Fragment key={discussion.id}>
      <div className="p-4">
        {discussion.isResolved && (
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <CheckIcon className="size-3.5" />
              Resolved
            </p>
            {canReopen && (
              <Button type="button" variant="ghost" size="xs" className="text-muted-foreground" disabled={isReopening} onClick={() => void setDiscussionResolved(discussion.id, false)}>
                <RotateCcwIcon />
                Reopen
              </Button>
            )}
          </div>
        )}
        {discussion.comments.map((comment, index) => (
          <Comment
            key={comment.id ?? index}
            comment={comment}
            discussionLength={discussion.comments.length}
            documentContent={discussion?.documentContent}
            editingId={editingId}
            index={index}
            isResolved={discussion.isResolved}
            setEditingId={setEditingId}
            showDocumentContent
          />
        ))}
        {!discussion.isResolved && <CommentCreateForm discussionId={discussion.id} />}
      </div>

      {!isLast && <div className="h-px w-full bg-muted" />}
    </React.Fragment>
  )
}

const useResolvedDiscussion = (commentNodes: NodeEntry<TCommentText>[], blockPath: Path) => {
  const { api, getOption, setOption } = useEditorPlugin(commentPlugin)

  const discussions = usePluginOption(discussionPlugin, 'discussions')
  const shownIds = usePluginOption(commentPlugin, 'shownIds')

  const commentsIds = new Set(commentNodes.flatMap(([node]) => getCommentLeafIds(node, shownIds).visibleIds))
  const uniquePathMap = usePluginOption(commentPlugin, 'uniquePathMap')

  React.useLayoutEffect(() => {
    const map = getOption('uniquePathMap')
    let nextMap: Map<string, Path> | undefined

    commentsIds.forEach((id) => {
      const previousPath = map.get(id)
      if (PathApi.isPath(previousPath) && api.comment.node({ id, at: previousPath })) return

      nextMap ??= new Map(map)
      nextMap.set(id, blockPath)
    })

    if (nextMap) setOption('uniquePathMap', nextMap)
  })

  const resolvedDiscussions = discussions
    .map((d: TDiscussion) => ({
      ...d,
      createdAt: new Date(d.createdAt),
    }))
    .filter((item: TDiscussion) => {
      /** If comment cross blocks just show it in the first block */
      const firstBlockPath = uniquePathMap.get(item.id)

      if (!firstBlockPath) return false
      if (!PathApi.equals(firstBlockPath, blockPath)) return false

      return api.comment.has({ id: item.id }) && commentsIds.has(item.id)
    })

  return resolvedDiscussions
}
