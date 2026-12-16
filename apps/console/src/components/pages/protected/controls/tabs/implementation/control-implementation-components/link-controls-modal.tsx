'use client'

import { useMemo } from 'react'
import { useParams } from 'next/navigation'
import { Button } from '@theopenlane/ui/button'
import { ObjectTypeObjects } from '@/components/shared/object-association/object-association-config'
import { AssociateObjectsDialog } from '@/components/shared/object-association/picker/associate-objects-dialog'
import { type TAssociationUpdateInput } from '@/components/shared/object-association/types/TObjectAssociationMap'
import { getEdgeIds } from '@/components/shared/object-association/utils'
import { getControlImplementationTitle } from '@/utils/control-implementation'
import { useControllableOpen } from '@/hooks/useControllableOpen'
import { useGetControlImplementationById, useUpdateControlImplementation } from '@/lib/graphql-hooks/control-implementation'

const ALLOWED_OBJECT_TYPES = [ObjectTypeObjects.CONTROL, ObjectTypeObjects.SUB_CONTROL]

type TLinkControlsModalProps = {
  controlImplementationId: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export const LinkControlsModal = ({ controlImplementationId, open: controlledOpen, onOpenChange }: TLinkControlsModalProps) => {
  const { subcontrolId } = useParams<{ id: string; subcontrolId: string }>()
  const [open, setOpen, isControlled] = useControllableOpen({ open: controlledOpen, onOpenChange })
  const { mutateAsync: update } = useUpdateControlImplementation()
  const { data: fetchedImplementation, isPlaceholderData } = useGetControlImplementationById(open ? controlImplementationId : null)

  const controlImplementation = isPlaceholderData ? undefined : fetchedImplementation

  const initialData = useMemo(
    () =>
      controlImplementation
        ? {
            controlIDs: getEdgeIds(controlImplementation.controls?.edges),
            subcontrolIDs: getEdgeIds(controlImplementation.subcontrols?.edges),
          }
        : undefined,
    [controlImplementation],
  )

  const handleSave = async (input: TAssociationUpdateInput<keyof NonNullable<typeof initialData>>) => {
    await update({ updateControlImplementationId: controlImplementationId, input })
  }

  return (
    <AssociateObjectsDialog
      sourceType={ObjectTypeObjects.CONTROL_IMPLEMENTATION}
      sourceName={controlImplementation ? getControlImplementationTitle(controlImplementation) : ''}
      initialData={initialData}
      allowedObjectTypes={ALLOWED_OBJECT_TYPES}
      defaultSelectedObject={subcontrolId ? ObjectTypeObjects.SUB_CONTROL : ObjectTypeObjects.CONTROL}
      successMessage="Associations updated successfully."
      onSave={handleSave}
      trigger={isControlled ? undefined : <Button className="h-8 px-2!">Set Association</Button>}
      open={open}
      onOpenChange={setOpen}
    />
  )
}
