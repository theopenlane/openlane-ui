'use client'

import React, { useMemo } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@repo/ui/button'
import { cn } from '@repo/ui/lib/utils'
import ObjectSheetLink from '@/components/shared/object-sheet-link/object-sheet-link'
import { ObjectAssociationNodeEnum } from '@/components/shared/object-association/types/object-association-types'
import { useOpenObjectSheet } from '@/providers/sheet-navigation-provider'
import { RelatedControlsCell } from '@/components/shared/crud-base/columns/related-controls-cell'
import { DocumentStatusBadge } from '@/components/shared/enum-mapper/policy-enum'
import { SetAssociationDialog } from '@/components/shared/object-association/set-association-dialog'
import { ObjectTypeObjects } from '@/components/shared/object-association/object-association-config'
import { type TAssociationUpdateInput } from '@/components/shared/object-association/types/TObjectAssociationMap'
import Skeleton from '@/components/shared/skeleton/skeleton'
import { getNodes } from '@/lib/graphql-hooks/connection'
import { type TLinkedControlImplementations } from '@/lib/graphql-hooks/control-implementation'
import { getControlImplementationTitle, sortByRefCode } from '@/utils/control-implementation'
import { pluralizeWithCount } from '@/utils/strings'

const ALLOWED_OBJECT_TYPES = [ObjectTypeObjects.CONTROL_IMPLEMENTATION]
const INITIAL_DATA_KEYS = { controlImplementationIDs: 'controlImplementations' }

type TLinkedControlImplementationsCardProps = {
  parentLabel: string
  invalidateQueryKey: string
  connection: TLinkedControlImplementations | undefined
  isPending: boolean
  error: Error | null
  canEdit: boolean
  onUpdate: (input: TAssociationUpdateInput<'controlImplementationIDs'>) => Promise<unknown>
  showHeading?: boolean
}

export const LinkedControlImplementationsCard = ({ parentLabel, invalidateQueryKey, connection, isPending, error, canEdit, onUpdate, showHeading = true }: TLinkedControlImplementationsCardProps) => {
  const openObjectSheet = useOpenObjectSheet()
  const implementations = useMemo(
    () =>
      getNodes(connection).map((implementation) => ({
        ...implementation,
        title: getControlImplementationTitle(implementation),
        controlEdges: sortByRefCode(implementation.controls),
        subcontrolEdges: sortByRefCode(implementation.subcontrols),
      })),
    [connection],
  )
  const totalCount = connection?.totalCount ?? 0

  const dialogConfig = useMemo(
    () => ({
      dataRootField: 'linked',
      invalidateQueryKey,
      successMessage: `${parentLabel} updated`,
      allowedObjectTypes: ALLOWED_OBJECT_TYPES,
      initialDataKeys: INITIAL_DATA_KEYS,
    }),
    [invalidateQueryKey, parentLabel],
  )
  const associationsData = useMemo(() => (connection ? { linked: { controlImplementations: connection } } : undefined), [connection])

  return (
    <section className="space-y-3">
      <div className={cn('flex items-center gap-2', showHeading ? 'justify-between' : 'justify-end')}>
        {showHeading && <h3 className="text-base font-semibold">Control Implementations</h3>}
        {canEdit && connection && (
          <SetAssociationDialog
            config={dialogConfig}
            associationsData={associationsData}
            onUpdate={async (input) => {
              await onUpdate(input)
            }}
            defaultSelectedObject={ObjectTypeObjects.CONTROL_IMPLEMENTATION}
            trigger={
              <Button type="button" variant="secondary" icon={<Plus size={16} />} iconPosition="left">
                Link
              </Button>
            }
          />
        )}
      </div>
      {isPending ? (
        <Skeleton height={64} className="w-full rounded-md" />
      ) : error || !connection ? (
        <p className="text-sm text-destructive">The linked control implementations could not be loaded.</p>
      ) : implementations.length === 0 ? (
        <p className="text-sm text-muted-foreground">No control implementations are linked to this {parentLabel.toLowerCase()}.</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border">
          {implementations.map((implementation) => (
            <li key={implementation.id} className="flex flex-col gap-2 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ObjectSheetLink id={implementation.id} kind={ObjectAssociationNodeEnum.CONTROL_IMPLEMENTATION} label={implementation.title} onOpenSheet={openObjectSheet} />
                {implementation.status && <DocumentStatusBadge status={implementation.status} />}
              </div>
              <RelatedControlsCell controlEdges={implementation.controlEdges} subcontrolEdges={implementation.subcontrolEdges} />
            </li>
          ))}
        </ul>
      )}
      {totalCount > implementations.length && (
        <p className="text-xs text-muted-foreground">
          Showing the {implementations.length} most recently updated of {pluralizeWithCount(totalCount, 'linked implementation')}.
        </p>
      )}
    </section>
  )
}
