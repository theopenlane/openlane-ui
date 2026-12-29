'use client'

import React from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@theopenlane/ui/button'
import { OPENLANE_TRUST_CENTER_STANDARD } from '@/constants/system-standards'
import { useNotification } from '@/hooks/useNotification'
import { invalidateControlQueries } from '@/lib/graphql-hooks/control'
import { useCloneControls, useSystemStandard } from '@/lib/graphql-hooks/standard'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import ControlsEmptyState from './controls-empty-state'

const CatalogSetup: React.FC<{ canEditTrustCenter: boolean }> = ({ canEditTrustCenter }) => {
  const { standardId } = useSystemStandard(OPENLANE_TRUST_CENTER_STANDARD)
  const { mutateAsync: cloneControls, isPending } = useCloneControls()
  const queryClient = useQueryClient()
  const { successNotification, errorNotification } = useNotification()

  const handleAddControls = async () => {
    if (!standardId) return
    try {
      await cloneControls({ input: { standardID: standardId } })
      invalidateControlQueries(queryClient)
      successNotification({ title: 'Controls added', description: 'Trust center controls have been added to your workspace.' })
    } catch (error) {
      errorNotification({ title: 'Error adding controls', description: parseErrorMessage(error) })
    }
  }

  return (
    <ControlsEmptyState
      title="Set up your trust center controls"
      description="Add the recommended controls to your workspace. These won't be published to your trust center until you choose to include them."
    >
      {canEditTrustCenter && (
        <Button variant="primary" onClick={handleAddControls} disabled={!standardId || isPending}>
          {isPending ? 'Adding controls...' : 'Add controls'}
        </Button>
      )}
    </ControlsEmptyState>
  )
}

export default CatalogSetup
