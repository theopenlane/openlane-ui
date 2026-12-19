'use client'

import React, { useEffect } from 'react'
import { FormProvider } from 'react-hook-form'
import { type UpdateControlInput } from '@repo/codegen/src/schema'
import { Button } from '@theopenlane/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { useSyncChoice } from '@/components/shared/public-representation-sync/use-sync-choice'
import { orClear, type TFieldMappers, useDirtyInput } from '@/hooks/useDirtyInput'
import { useDiscardGuard } from '@/hooks/useDiscardGuard'
import { useExclusiveAction } from '@/hooks/useExclusiveAction'
import { useNotification } from '@/hooks/useNotification'
import { useSaveTrustCenterControls, type TSaveTrustCenterControlItem } from '@/lib/graphql-hooks/trust-center-control'
import { htmlToText } from '@/lib/html/html-to-text'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import TrustCenterControlFields from './trust-center-control-fields'
import { sourceLabel, UNCATEGORIZED, type TTrustCenterControlRow } from './trust-center-control-rows'
import { usePublicRepresentationInput } from './use-public-representation-input'
import useTrustCenterControlFormSchema, { type TTrustCenterControlFormData } from './use-trust-center-control-form-schema'

const TRUST_CENTER_CONTROL_UPDATE_FIELDS = {
  title: orClear('clearTitle'),
  description: orClear('clearDescription'),
  category: orClear('clearCategory'),
} satisfies TFieldMappers<TTrustCenterControlFormData, UpdateControlInput>

type TEditControlDialogProps = {
  row: TTrustCenterControlRow
  categories: string[]
  onClose: () => void
}

const EditControlDialog: React.FC<TEditControlDialogProps> = ({ row, categories, onClose }) => {
  const { source, trustCenterControlId } = row
  const isDescriptionRequired = !trustCenterControlId || !!row.description
  const { form } = useTrustCenterControlFormSchema({
    isDescriptionRequired,
    defaultValues: { title: row.title, description: row.description, category: row.category === UNCATEGORIZED ? '' : row.category },
  })
  const { isDirty } = form.formState
  const buildDirtyInput = useDirtyInput(form)
  const { requestClose, close, setHasUnsavedChanges, discardDialog } = useDiscardGuard(onClose)
  const { mutateAsync: saveControls } = useSaveTrustCenterControls()
  const { pending, runExclusive } = useExclusiveAction<'save'>()
  const toPublicRepresentationInput = usePublicRepresentationInput()
  const { askSyncChoice, syncDialog } = useSyncChoice()
  const { successNotification, errorNotification } = useNotification()

  useEffect(() => {
    setHasUnsavedChanges(isDirty)
  }, [isDirty, setHasUnsavedChanges])

  const buildSaveItem = async (values: TTrustCenterControlFormData, input: UpdateControlInput): Promise<TSaveTrustCenterControlItem | null> => {
    if (!trustCenterControlId) {
      return source ? { key: row.key, sourceControlId: source.id, sourceInput: await toPublicRepresentationInput(values.description) } : null
    }

    const item = { key: row.key, trustCenterControlId, input }
    if (!source || !input.description || htmlToText(source.publicRepresentation ?? '') === input.description) return item

    const choice = await askSyncChoice({
      title: 'Update the linked control too?',
      description: `This text is the public representation of ${sourceLabel(source)}. Updating both saves it there as plain text, without formatting.`,
      singleLabel: 'Only the trust center',
      bothLabel: 'Update both',
    })
    if (choice === 'cancel') return null
    return choice === 'both' ? { ...item, sourceControlId: source.id, sourceInput: await toPublicRepresentationInput(values.description) } : item
  }

  const handleSave = async (values: TTrustCenterControlFormData) => {
    const input = await buildDirtyInput<UpdateControlInput>(values, TRUST_CENTER_CONTROL_UPDATE_FIELDS)
    if (Object.keys(input).length === 0) {
      close()
      return
    }

    const item = await buildSaveItem(values, input)
    if (!item) return

    const [failure] = await saveControls([item])
    if (failure) {
      errorNotification({ title: 'Could not save the control', description: parseErrorMessage(failure.error) })
      return
    }
    successNotification({ title: 'Control updated' })
    close()
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.stopPropagation()
    return form.handleSubmit((values) => runExclusive('save', () => handleSave(values)))(event)
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && requestClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{trustCenterControlId ? 'Edit trust center control' : 'Edit public representation'}</DialogTitle>
          <DialogDescription>
            {trustCenterControlId
              ? `${row.isPublished ? 'This control is published, so visitors see your changes right away.' : 'Write the control the way customers should read it.'}`
              : `This is the public representation of ${source ? sourceLabel(source) : row.refCode}. It is saved as plain text, without formatting.`}
          </DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <TrustCenterControlFields categories={categories} isDescriptionRequired={isDescriptionRequired} isDescriptionOnly={!trustCenterControlId} />
            <DialogFooter>
              <Button type="button" variant="secondary" disabled={!!pending} onClick={requestClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={!!pending} loading={!!pending}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
        {syncDialog}
        {discardDialog}
      </DialogContent>
    </Dialog>
  )
}

export default EditControlDialog
