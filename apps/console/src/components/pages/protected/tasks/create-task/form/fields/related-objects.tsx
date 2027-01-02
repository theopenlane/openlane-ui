'use client'

import React from 'react'
import { Info, PencilLine, SlidersHorizontal } from 'lucide-react'
import { type TaskQuery } from '@repo/codegen/src/schema'
import { getHrefForObjectType } from '@/utils/getHrefForObjectType'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@theopenlane/ui/tooltip'
import ObjectsChip from '@/components/shared/objects-chip/objects-chip'
import { type ObjectAssociationType } from '@/components/shared/enum-mapper/object-association-enum'
import { buildAssociationItems, getAssociationItemTypeLabel } from '@/components/shared/object-association/association-items'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { Link } from '@/components/shared/link/link'
import { useTaskAssociations } from '@/lib/graphql-hooks/task'
import { ObjectTypes } from '@repo/codegen/src/type-names'

type TRelatedItem = { id: string; name: string; value: string; controlId?: string; details?: string | null; kind: ObjectAssociationType }

type RelatedObjectsProps = {
  taskData: TaskQuery['task'] | undefined
}

const RelatedObjects: React.FC<RelatedObjectsProps> = ({ taskData }) => {
  const plateEditorHelper = usePlateEditor()
  const { data: associationData } = useTaskAssociations(taskData?.id)

  const handleRelatedObjects = () => {
    const itemsDictionary: Record<string, TRelatedItem> = {
      ...associationData?.task?.controlObjectives?.edges?.reduce(
        (acc: Record<string, TRelatedItem>, item) => {
          const name = item?.node?.name || item?.node?.displayID
          const id = item?.node?.id
          const details = item?.node?.desiredOutcome
          const controlId = item?.node?.controls?.edges?.[0]?.node?.id
          if (name && id) acc[id] = { id, name, value: 'Control objective', controlId, details: details, kind: 'controlObjectives' }
          return acc
        },
        {} as Record<string, TRelatedItem>,
      ),

      ...associationData?.task?.controls?.edges?.reduce(
        (acc, item) => {
          const name = item?.node?.refCode || item?.node?.displayID
          const id = item?.node?.id
          const details = item?.node?.description
          if (name && id) acc[id] = { id, name, value: ObjectTypes.CONTROL, details: details, kind: 'controls' }
          return acc
        },
        {} as Record<string, TRelatedItem>,
      ),

      ...associationData?.task?.subcontrols?.edges?.reduce(
        (acc: Record<string, TRelatedItem>, item) => {
          const name = item?.node?.refCode || item?.node?.displayID
          const id = item?.node?.id
          const controlId = item?.node?.controlID
          const details = item?.node?.description
          if (name && id) {
            acc[id] = { id, name, value: ObjectTypes.SUBCONTROL, controlId, details: details, kind: 'subcontrols' }
          }
          return acc
        },
        {} as Record<string, TRelatedItem>,
      ),

      ...associationData?.task?.programs?.edges?.reduce(
        (acc, item) => {
          const name = item?.node?.name || item?.node?.displayID
          const id = item?.node?.id
          const details = item?.node?.description
          if (name && id) acc[id] = { id, name, value: 'Program', details: details, kind: 'programs' }
          return acc
        },
        {} as Record<string, TRelatedItem>,
      ),

      ...associationData?.task?.procedures?.edges?.reduce(
        (acc, item) => {
          const name = item?.node?.name || item?.node?.displayID
          const id = item?.node?.id
          const details = item?.node?.summary
          if (name && id) acc[id] = { id, name, value: 'Procedure', details: details, kind: 'procedures' }
          return acc
        },
        {} as Record<string, TRelatedItem>,
      ),

      ...associationData?.task?.internalPolicies?.edges?.reduce(
        (acc, item) => {
          const name = item?.node?.name || item?.node?.displayID
          const id = item?.node?.id
          const details = item?.node?.summary
          if (name && id) acc[id] = { id, name, value: 'Policy', details: details, kind: 'policies' }
          return acc
        },
        {} as Record<string, TRelatedItem>,
      ),

      ...associationData?.task?.evidence?.edges?.reduce(
        (acc, item) => {
          const name = item?.node?.name || item?.node?.displayID
          const id = item?.node?.id
          const details = item?.node?.description
          if (name && id) acc[id] = { id, name, value: 'Evidence', details: details, kind: 'evidences' }
          return acc
        },
        {} as Record<string, TRelatedItem>,
      ),

      ...associationData?.task?.groups?.edges?.reduce(
        (acc, item) => {
          const name = item?.node?.name || item?.node?.displayID
          const id = item?.node?.id
          const details = item?.node?.description
          if (name && id) acc[id] = { id, name, value: 'Group', details: details, kind: 'groups' }
          return acc
        },
        {} as Record<string, TRelatedItem>,
      ),

      ...associationData?.task?.risks?.edges?.reduce(
        (acc, item) => {
          const name = item?.node?.name || item?.node?.displayID
          const id = item?.node?.id
          const details = item?.node?.details
          if (name && id) acc[id] = { id, name, value: 'Risk', details: details, kind: 'risks' }
          return acc
        },
        {} as Record<string, TRelatedItem>,
      ),

      ...taskData?.tasks?.reduce(
        (acc, item) => {
          const name = item?.title || item?.displayID
          const id = item?.id
          const details = item?.details
          if (name && id) acc[id] = { id, name, value: 'Task', details: details, kind: 'tasks' }
          return acc
        },
        {} as Record<string, TRelatedItem>,
      ),

      ...Object.fromEntries(
        buildAssociationItems(['scans', 'identityHolders', 'findings', 'vulnerabilities'], associationData?.task).map(({ id, name, kind }) => [
          id,
          { id, name, value: getAssociationItemTypeLabel(kind), kind } satisfies TRelatedItem,
        ]),
      ),
    }

    return (
      <div className="flex flex-wrap gap-2">
        {Object.values(itemsDictionary).map(({ id, name, value, controlId, details, kind }) => {
          const href = getHrefForObjectType(kind, {
            id,
            control: controlId ? { id: controlId } : undefined,
          })

          const isLinkable = !!href && !((value === 'Subcontrol' || value === 'Control objective') && !controlId)
          return (
            <TooltipProvider key={id}>
              <Tooltip>
                <TooltipTrigger onClick={(e) => e.preventDefault()} className="bg-unset">
                  <ObjectsChip name={name} objectType={kind} />
                </TooltipTrigger>
                <TooltipContent>
                  <div>
                    <div className="flex flex-row gap-4 items-center border-b pb-2 pt-2">
                      <div className="flex items-center gap-1">
                        <SlidersHorizontal size={12} />
                        <span className="font-medium">Name</span>
                      </div>
                      {isLinkable ? (
                        <Link href={href} prefetch={false} className="pl-3">
                          {name}
                        </Link>
                      ) : (
                        <span className="pl-3">{name}</span>
                      )}
                    </div>
                    <div className="flex flex-row gap-4 items-center border-b pb-2 pt-2">
                      <div className="flex items-center gap-1">
                        <Info size={12} />
                        <span className="font-medium">Type</span>
                      </div>
                      <span className="cursor-pointer wrap-break-word">{value}</span>
                    </div>
                    <div className="flex flex-col pt-2">
                      <div className="flex items-center gap-1">
                        <PencilLine size={12} />
                        <span className="font-medium">Description</span>
                      </div>
                      <div className="max-w-xs line-clamp-4">{details ? plateEditorHelper.convertToReadOnly(details) : 'No details available'}</div>
                    </div>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )
        })}
      </div>
    )
  }

  return handleRelatedObjects()
}

export default RelatedObjects
