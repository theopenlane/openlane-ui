import React, { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import SectionCard from '@/components/shared/section-card/section-card'
import AssociationItemList from './association-item-list'
import { type TAssociationItem } from './association-items'
import { type ObjectTypeObjects } from './object-association-config'
import { AssociateObjectsDialog } from './picker/associate-objects-dialog'
import { type TAssociationUpdateInput, type TObjectAssociationMap } from './types/TObjectAssociationMap'
import { useAssociationItems } from './use-association-items'

type TAssociationSelectionCardProps = {
  title: string
  description?: string
  selection: TObjectAssociationMap<string>
  onApply: (input: TAssociationUpdateInput<string>) => Promise<void>
  onRemove: (item: TAssociationItem) => void
  sourceType: ObjectTypeObjects
  sourceName: string
  allowedObjectTypes: readonly ObjectTypeObjects[]
  defaultSelectedObject?: ObjectTypeObjects
  successMessage: string
  isSeeding?: boolean
  isSeedError?: boolean
}

const AssociationSelectionCard: React.FC<TAssociationSelectionCardProps> = ({
  title,
  description,
  selection,
  onApply,
  onRemove,
  sourceType,
  sourceName,
  allowedObjectTypes,
  defaultSelectedObject,
  successMessage,
  isSeeding = false,
  isSeedError = false,
}) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const { items, isLoading } = useAssociationItems(selection, allowedObjectTypes)

  return (
    <>
      <SectionCard
        title={title}
        count={isSeeding || isLoading ? undefined : items.length}
        action={
          <Button type="button" variant="secondary" icon={<Plus size={16} />} iconPosition="left" disabled={isSeeding} onClick={() => setIsDialogOpen(true)}>
            Link Object
          </Button>
        }
      >
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
        <AssociationItemList items={isSeeding ? [] : items} isLoading={isSeeding || isLoading} isError={isSeedError} interactive={false} onRemove={onRemove} />
      </SectionCard>
      <AssociateObjectsDialog
        sourceType={sourceType}
        sourceName={sourceName}
        initialData={isSeeding ? undefined : selection}
        allowedObjectTypes={allowedObjectTypes}
        defaultSelectedObject={defaultSelectedObject}
        successMessage={successMessage}
        onSave={onApply}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      />
    </>
  )
}

export default AssociationSelectionCard
