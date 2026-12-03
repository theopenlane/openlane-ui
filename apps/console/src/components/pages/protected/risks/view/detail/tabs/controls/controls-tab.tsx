'use client'

import React, { useState } from 'react'
import { LinkedControlsPanel } from '@/components/shared/linked-controls/linked-controls-panel'
import { LINKABLE_CONTROL_TYPES } from '@/components/shared/object-association/association-configs'
import { ObjectTypeObjects } from '@/components/shared/object-association/object-association-config'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { useRiskLinkedControls } from '@/lib/graphql-hooks/risk'
import { SetRiskAssociationDialog } from '@/components/pages/protected/risks/set-risk-association-dialog'

type TControlsTabProps = {
  riskId: string
  canEdit: boolean
}

const ControlsTab: React.FC<TControlsTabProps> = ({ riskId, canEdit }) => {
  const [showArchived, setShowArchived] = useState(false)
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false)
  const { data, isPending, isPlaceholderData, error } = useRiskLinkedControls(riskId, { includeArchived: showArchived })
  useQueryErrorNotification({ error, description: 'Failed to load linked controls' })

  return (
    <>
      <LinkedControlsPanel
        source={data?.risk}
        isPending={isPending}
        isRefreshing={isPlaceholderData}
        showArchived={showArchived}
        onShowArchivedChange={setShowArchived}
        emptyDescription="Link the controls that mitigate this risk to track how it is covered across your frameworks."
        onLinkControls={canEdit ? () => setIsLinkDialogOpen(true) : undefined}
      />
      {canEdit && (
        <SetRiskAssociationDialog
          riskId={riskId}
          open={isLinkDialogOpen}
          onOpenChange={setIsLinkDialogOpen}
          defaultSelectedObject={ObjectTypeObjects.CONTROL}
          allowedObjectTypes={LINKABLE_CONTROL_TYPES}
        />
      )}
    </>
  )
}

export default ControlsTab
