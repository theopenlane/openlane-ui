'use client'

import React, { useState } from 'react'
import { Button } from '@theopenlane/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { useExclusiveAction } from '@/hooks/useExclusiveAction'
import { useNotification } from '@/hooks/useNotification'
import { useSaveTrustCenterControls, type TPublicRepresentationControl } from '@/lib/graphql-hooks/trust-center-control'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import SourceControlPicker from './source-control-picker'
import { getSourceMappings, rowLabel, sourceLabel, toTagsInput, type TTrustCenterControlRow } from './trust-center-control-rows'
import { usePublicRepresentationInput } from './use-public-representation-input'

type TLinkControlDialogProps = {
  row: TTrustCenterControlRow
  linkedSourceIds: string[]
  onClose: () => void
}

const LinkControlDialog: React.FC<TLinkControlDialogProps> = ({ row, linkedSourceIds, onClose }) => {
  const [source, setSource] = useState<TPublicRepresentationControl | null>(null)
  const { mutateAsync: saveControls } = useSaveTrustCenterControls()
  const { pending, runExclusive } = useExclusiveAction<'link'>()
  const toPublicRepresentationInput = usePublicRepresentationInput()
  const { successNotification, errorNotification } = useNotification()

  const handleLink = async () => {
    if (!source || !row.trustCenterControlId) return
    const [failure] = await saveControls([
      {
        key: row.key,
        trustCenterControlId: row.trustCenterControlId,
        sourceControlId: source.id,
        linkToSource: true,
        sourceInput: row.description ? await toPublicRepresentationInput(row.description) : undefined,
        input: toTagsInput(getSourceMappings(source)),
      },
    ])
    if (failure) {
      errorNotification({ title: 'Could not link the control', description: parseErrorMessage(failure.error) })
      return
    }
    successNotification({ title: `Linked to ${sourceLabel(source)}` })
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Link to a control</DialogTitle>
          <DialogDescription>The control you pick uses &quot;{rowLabel(row)}&quot; as its public representation, and the trust center shows its framework mappings.</DialogDescription>
        </DialogHeader>
        <SourceControlPicker value={source} onChange={setSource} excludedIds={linkedSourceIds} />
        <DialogFooter>
          <Button type="button" variant="secondary" disabled={!!pending} onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={!source || !!pending} loading={!!pending} onClick={() => runExclusive('link', handleLink)}>
            Link control
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default LinkControlDialog
