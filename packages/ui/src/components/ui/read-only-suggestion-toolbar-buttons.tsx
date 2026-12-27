'use client'

import { PencilLineIcon } from 'lucide-react'
import isEqual from 'lodash/isEqual.js'
import type { Value } from 'platejs'
import { flushSync } from 'react-dom'
import { useEditorRef, useEditorSelector, usePlateState, usePluginOption } from 'platejs/react'

import { discussionPlugin } from '@theopenlane/ui/components/editor/plugins/discussion-kit.tsx'
import { suggestionPlugin } from '@theopenlane/ui/components/editor/plugins/suggestion-kit.tsx'
import { useSaveDiscussion } from '@theopenlane/ui/components/editor/use-save-discussion.ts'
import { useExclusiveAction } from 'console/src/hooks/useExclusiveAction'
import { useNotification } from 'console/src/hooks/useNotification'
import { parseErrorMessage } from 'console/src/utils/graphQlErrorMatcher'
import { CancelButton } from 'console/src/components/shared/cancel-button.tsx/cancel-button'
import { SaveButton } from 'console/src/components/shared/save-button/save-button'

import { ToolbarButton, ToolbarGroup } from './toolbar'

export const useHasUnsavedSuggestions = (): boolean => {
  const baseline = usePluginOption(suggestionPlugin, 'baseline')

  return useEditorSelector((editor) => baseline !== null && editor.children !== baseline && !isEqual(editor.children, baseline), [baseline])
}

const useSuggestingSession = () => {
  const editor = useEditorRef()
  const [, setReadOnly] = usePlateState('readOnly')

  const start = () => {
    editor.history.undos = []
    editor.history.redos = []
    editor.setOptions(suggestionPlugin, { baseline: editor.children, isSuggesting: true })
    editor.tf.select(editor.api.end([]))
    flushSync(() => setReadOnly(false))
    editor.tf.focus()
  }

  const stop = () => {
    editor.tf.deselect()
    editor.tf.blur()
    editor.setOptions(suggestionPlugin, { baseline: null, isSuggesting: false })
    setReadOnly(true)
  }

  const discard = (baseline: Value) => {
    stop()
    editor.tf.withoutSaving(() => editor.tf.setValue(baseline))
  }

  return { start, stop, discard }
}

const SuggestingControls = ({ baseline, canSave }: { baseline: Value; canSave: boolean }) => {
  const { stop, discard } = useSuggestingSession()
  const [, setReadOnly] = usePlateState('readOnly')
  const hasChanges = useHasUnsavedSuggestions()
  const { pending, runExclusive } = useExclusiveAction<'save'>()
  const isSaving = pending === 'save'
  const { saveDocument } = useSaveDiscussion()
  const { successNotification, errorNotification } = useNotification()

  const save = () =>
    runExclusive('save', async () => {
      setReadOnly(true)
      try {
        await saveDocument()
        stop()
        successNotification({ title: 'Suggestions saved' })
      } catch (error) {
        setReadOnly(false)
        errorNotification({ title: 'Failed to save suggestions', description: parseErrorMessage(error) })
      }
    })

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground">Suggesting</span>
      <CancelButton title="Discard" onClick={() => (hasChanges ? discard(baseline) : stop())} disabled={isSaving} />
      <SaveButton type="button" onClick={() => void save()} disabled={!canSave || !hasChanges || isSaving} isSaving={isSaving} loading={isSaving} />
    </div>
  )
}

export const ReadOnlySuggestionToolbarButtons = () => {
  const { start } = useSuggestingSession()
  const canEditDocument = usePluginOption(discussionPlugin, 'canEditDocument')
  const isSuggesting = usePluginOption(suggestionPlugin, 'isSuggesting')
  const baseline = usePluginOption(suggestionPlugin, 'baseline')

  const isInSession = isSuggesting && baseline !== null

  if (!canEditDocument && !isInSession) return null

  return (
    <ToolbarGroup className="pointer-events-auto">
      {isInSession ? (
        <SuggestingControls baseline={baseline} canSave={canEditDocument} />
      ) : (
        <ToolbarButton onMouseDown={(e) => e.preventDefault()} onClick={start} data-plate-prevent-overlay tooltip="Suggest edits">
          <PencilLineIcon />
        </ToolbarButton>
      )}
    </ToolbarGroup>
  )
}
