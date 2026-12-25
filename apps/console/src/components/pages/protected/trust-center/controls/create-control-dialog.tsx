'use client'

import React, { useEffect, useId, useState } from 'react'
import { FormProvider } from 'react-hook-form'
import { Button } from '@theopenlane/ui/button'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { useDiscardGuard } from '@/hooks/useDiscardGuard'
import { useExclusiveAction } from '@/hooks/useExclusiveAction'
import { useNotification } from '@/hooks/useNotification'
import { useSaveTrustCenterControls, type TPublicRepresentationControl } from '@/lib/graphql-hooks/trust-center-control'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import SourceControlPicker from './source-control-picker'
import TrustCenterControlFields from './trust-center-control-fields'
import { getSourceMappings, sourceLabel, toTagsInput } from './trust-center-control-rows'
import { usePublicRepresentationInput } from './use-public-representation-input'
import { PUBLISHED_INPUT } from './use-publish-control-drafts'
import useTrustCenterControlFormSchema, { type TTrustCenterControlFormData } from './use-trust-center-control-form-schema'

type TCreateControlDialogProps = {
  categories: string[]
  linkedSourceIds: string[]
  onClose: () => void
  onCreated: () => void
}

const CreateControlDialog: React.FC<TCreateControlDialogProps> = ({ categories, linkedSourceIds, onClose, onCreated }) => {
  const publishId = useId()
  const [step, setStep] = useState<'details' | 'link'>('details')
  const [source, setSource] = useState<TPublicRepresentationControl | null>(null)
  const [publishNow, setPublishNow] = useState(true)
  const [createdIdBySource, setCreatedIdBySource] = useState<ReadonlyMap<string, string>>(() => new Map())
  const { form } = useTrustCenterControlFormSchema({ isCreate: true, defaultValues: { title: '', description: '', category: '' } })
  const { isDirty } = form.formState
  const { requestClose, close, setHasUnsavedChanges, discardDialog } = useDiscardGuard(onClose)
  const { mutateAsync: saveControls } = useSaveTrustCenterControls()
  const { pending, runExclusive } = useExclusiveAction<'create'>()
  const toPublicRepresentationInput = usePublicRepresentationInput()
  const { successNotification, errorNotification } = useNotification()

  useEffect(() => {
    setHasUnsavedChanges(isDirty)
  }, [isDirty, setHasUnsavedChanges])

  const handleCreate = async ({ title, description, category }: TTrustCenterControlFormData) => {
    if (!source) return
    const createdControlId = createdIdBySource.get(source.id)
    const target = createdControlId ? { trustCenterControlId: createdControlId, sourceControlId: source.id } : { sourceControlId: source.id }
    const [failure] = await saveControls([
      {
        ...target,
        key: source.id,
        sourceInput: await toPublicRepresentationInput(description),
        input: { title, description, category, clearSubcategory: true, ...toTagsInput(getSourceMappings(source)), ...(publishNow ? PUBLISHED_INPUT : {}) },
      },
    ])
    if (failure) {
      const { trustCenterControlId: createdId } = failure
      if (createdId) setCreatedIdBySource((previous) => new Map(previous).set(source.id, createdId))
      errorNotification({ title: 'Could not create the control', description: parseErrorMessage(failure.error) })
      return
    }
    successNotification({ title: publishNow ? `${title} published` : `${title} created`, description: `Linked to ${sourceLabel(source)}.` })
    onCreated()
    close()
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.stopPropagation()
    return form.handleSubmit((values) => (step === 'details' ? setStep('link') : runExclusive('create', () => handleCreate(values))))(event)
  }

  const isDetailsStep = step === 'details'

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && requestClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isDetailsStep ? 'Create trust center control' : 'Which control does this describe?'}</DialogTitle>
          <DialogDescription>
            {isDetailsStep
              ? 'Write the control the way customers should read it.'
              : 'Link it to a control in your organization. The trust center then shows that control’s framework mappings, and the control uses this text as its public representation.'}
          </DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {isDetailsStep ? (
              <>
                <TrustCenterControlFields categories={categories} isCreate />
                <label htmlFor={publishId} className="flex items-center gap-2 text-sm">
                  <Checkbox id={publishId} checked={publishNow} onCheckedChange={(checked) => setPublishNow(checked === true)} />
                  Publish to the trust center now
                </label>
              </>
            ) : (
              <SourceControlPicker value={source} onChange={setSource} excludedIds={linkedSourceIds} />
            )}
            <DialogFooter>
              <Button type="button" variant="secondary" disabled={!!pending} onClick={isDetailsStep ? requestClose : () => setStep('details')}>
                {isDetailsStep ? 'Cancel' : 'Back'}
              </Button>
              <Button key={step} type="submit" disabled={!!pending || (!isDetailsStep && !source)} loading={!!pending}>
                {isDetailsStep ? 'Next' : publishNow ? 'Create and publish' : 'Create control'}
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
        {discardDialog}
      </DialogContent>
    </Dialog>
  )
}

export default CreateControlDialog
