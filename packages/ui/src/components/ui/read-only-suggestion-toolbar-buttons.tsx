'use client'

import { CheckIcon, LoaderCircleIcon, PencilLineIcon, XIcon } from 'lucide-react'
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
    <>
      <ToolbarButton onMouseDown={(e) => e.preventDefault()} onClick={() => (hasChanges ? discard(baseline) : stop())} disabled={isSaving} data-plate-prevent-overlay tooltip="Discard suggestions">
        <XIcon />
      </ToolbarButton>
      <ToolbarButton
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => void save()}
        disabled={!canSave || !hasChanges || isSaving}
        data-plate-prevent-overlay
        className="text-primary"
        tooltip="Save suggestions"
      >
        {isSaving ? <LoaderCircleIcon className="animate-spin" /> : <CheckIcon />}
        <span>Save</span>
      </ToolbarButton>
    </>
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
