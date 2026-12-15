'use client'

import React, { useMemo, useState } from 'react'
import { aiEnabled } from '@repo/dally/ai'
import { Link2, Sparkles } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { LINKABLE_CONTROL_TYPES } from '@/components/shared/object-association/association-configs'
import { ObjectTypeObjects } from '@/components/shared/object-association/object-association-config'
import { LinkedControlsPanel } from '@/components/shared/linked-controls/linked-controls-panel'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { useControlImplementationLinkedControls } from '@/lib/graphql-hooks/control-implementation'
import { htmlToText } from '@/lib/html/html-to-text'
import { useControlSuggestions } from '@/lib/query-hooks/use-suggest-controls'
import { SetControlImplementationAssociationDialog } from '../../set-control-implementation-association-dialog'
import { SuggestionsPanel } from './suggestions-panel'

type TLinkedControlsSectionProps = {
  controlImplementationId: string
  details?: string | null
  canEdit: boolean
}

const LinkedControlsSection: React.FC<TLinkedControlsSectionProps> = ({ controlImplementationId, details, canEdit }) => {
  const [showArchived, setShowArchived] = useState(false)
  const { data, isPending, isPlaceholderData, error } = useControlImplementationLinkedControls(controlImplementationId, { includeArchived: showArchived })
  useQueryErrorNotification({ error, description: 'Failed to load linked controls' })

  const implementation = data?.controlImplementation
  const linkedIds = useMemo(() => new Set([...getNodes(implementation?.controls), ...getNodes(implementation?.subcontrols)].map(({ id }) => id)), [implementation])
  const detailsText = useMemo(() => htmlToText(details ?? '').trim(), [details])
  const canSuggest = canEdit && aiEnabled && !!detailsText
  const [requestedDetails, setRequestedDetails] = useState<string | null>(null)
  const showSuggestions = canSuggest && requestedDetails === detailsText
  const {
    data: suggestions,
    error: suggestionsError,
    isFetching: isSuggesting,
    refetch: retrySuggestions,
  } = useControlSuggestions({ controlImplementationId, details: detailsText, enabled: showSuggestions })

  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false)

  const emptyActions = canEdit && (
    <>
      <Button type="button" icon={<Link2 size={16} />} iconPosition="left" onClick={() => setIsLinkDialogOpen(true)}>
        Link Controls
      </Button>
      {canSuggest && (
        <Button type="button" variant="secondary" icon={<Sparkles size={16} />} iconPosition="left" onClick={() => setRequestedDetails(detailsText)} loading={isSuggesting} disabled={isSuggesting}>
          Suggest controls
        </Button>
      )}
    </>
  )

  return (
    <>
      <LinkedControlsPanel
        source={implementation}
        isPending={isPending}
        isRefreshing={isPlaceholderData}
        title="Controls"
        showArchived={showArchived}
        onShowArchivedChange={setShowArchived}
        emptyDescription="This implementation isn't counted toward any framework until it's linked to the controls it satisfies."
        emptyActions={emptyActions}
      />
      <div className="mt-4" aria-live="polite">
        {showSuggestions && (
          <SuggestionsPanel
            controlImplementationId={controlImplementationId}
            suggestions={suggestions}
            error={suggestionsError}
            isFetching={isSuggesting}
            linkedIds={linkedIds}
            onRetry={() => retrySuggestions()}
            onDismiss={() => setRequestedDetails(null)}
            onLinkControls={() => setIsLinkDialogOpen(true)}
          />
        )}
      </div>
      {canEdit && (
        <SetControlImplementationAssociationDialog
          controlImplementationId={controlImplementationId}
          open={isLinkDialogOpen}
          onOpenChange={setIsLinkDialogOpen}
          defaultSelectedObject={ObjectTypeObjects.CONTROL}
          allowedObjectTypes={LINKABLE_CONTROL_TYPES}
        />
      )}
    </>
  )
}

export default LinkedControlsSection
