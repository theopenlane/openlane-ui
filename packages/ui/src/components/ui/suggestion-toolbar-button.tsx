'use client'

import { SuggestionPlugin } from '@platejs/suggestion/react'
import { PencilLineIcon } from 'lucide-react'
import { useEditorPlugin, usePluginOption } from 'platejs/react'

import { useCanComment } from './comment-toolbar-button'
import { ToolbarButton } from './toolbar'

export const SuggestionToolbarButton = () => {
  const { setOption } = useEditorPlugin(SuggestionPlugin)
  const isSuggesting = usePluginOption(SuggestionPlugin, 'isSuggesting')
  const canComment = useCanComment()

  if (!canComment) return null

  return (
    <ToolbarButton
      pressed={isSuggesting}
      onClick={() => setOption('isSuggesting', !isSuggesting)}
      onMouseDown={(e) => e.preventDefault()}
      data-plate-prevent-overlay
      tooltip={isSuggesting ? 'Stop suggesting' : 'Suggest edits'}
    >
      <PencilLineIcon />
    </ToolbarButton>
  )
}
