'use client'

import { cn } from '@theopenlane/ui/lib/utils'
import { ToolbarGroup } from './toolbar'
import { ExportToolbarButton } from './export-toolbar-button'
import { CommentToolbarButton, ResolvedCommentsToolbarButton, useCanComment } from './comment-toolbar-button'
import { ReadOnlySuggestionToolbarButtons } from './read-only-suggestion-toolbar-buttons'

type ReadOnlyToolbarButtonsProps = {
  className?: string
}

export function ReadOnlyToolbarButtons({ className }: ReadOnlyToolbarButtonsProps) {
  const canComment = useCanComment()

  return (
    <div className={cn('flex justify-end bg-none border-none pointer-events-none', className)}>
      <ToolbarGroup className="pointer-events-auto">
        <ExportToolbarButton />
      </ToolbarGroup>
      {canComment && (
        <ToolbarGroup className="pointer-events-auto">
          <CommentToolbarButton />
          <ResolvedCommentsToolbarButton />
        </ToolbarGroup>
      )}
      {canComment && <ReadOnlySuggestionToolbarButtons />}
    </div>
  )
}
