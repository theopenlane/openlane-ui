'use client'

import React, { useState } from 'react'
import { useParams } from 'next/navigation'
import { useDeleteControlObjective, useUpdateControlObjective } from '@/lib/graphql-hooks/control-objective'
import { type ControlObjectiveListFieldsFragment, ControlObjectiveObjectiveStatus } from '@repo/codegen/src/schema'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import CreateControlObjectiveSheet from './control-objectives-components/create-control-objective-sheet'
import { ObjectiveItem } from './control-objectives-components/objective-item'
import { useCanEditObjects } from '@/lib/authz/use-can-edit-objects'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { hasOtherParentLinks } from '@/lib/graphql-hooks/control-association'

type ControlObjectivesProps = {
  edges: { node: ControlObjectiveListFieldsFragment }[] | undefined
  emptyState?: React.ReactNode
}

const ControlObjectives: React.FC<ControlObjectivesProps> = ({ edges, emptyState }) => {
  const { id, subcontrolId } = useParams<{ id: string; subcontrolId?: string }>()
  const [showCreateSheet, setShowCreateSheet] = useState(false)
  const [editData, setEditData] = useState<ControlObjectiveListFieldsFragment | null>(null)
  const { successNotification, errorNotification } = useNotification()

  const { mutateAsync: updateObjective } = useUpdateControlObjective()
  const { mutateAsync: deleteObjective } = useDeleteControlObjective()
  const canEditObjective = useCanEditObjects(ObjectTypes.CONTROL_OBJECTIVE, edges?.map(({ node }) => node.id) ?? [])

  const handleDelete = async (node: ControlObjectiveListFieldsFragment) => {
    const shouldUnlink = hasOtherParentLinks(node)

    try {
      if (shouldUnlink) {
        const input = subcontrolId ? { removeSubcontrolIDs: [subcontrolId] } : { removeControlIDs: [id] }
        await updateObjective({ updateControlObjectiveId: node.id, input })
        successNotification({ title: 'Control Objective unlinked' })
      } else {
        await deleteObjective({ deleteControlObjectiveId: node.id })
        successNotification({ title: 'Control Objective deleted' })
      }
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  const handleUnarchive = async (node: ControlObjectiveListFieldsFragment) => {
    try {
      await updateObjective({
        input: { status: ControlObjectiveObjectiveStatus.ACTIVE },
        updateControlObjectiveId: node.id,
      })

      successNotification({
        title: 'Objective unarchived',
        description: `${node.name} is now active.`,
      })
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  return (
    <div className="space-y-6">
      <CreateControlObjectiveSheet
        open={showCreateSheet}
        onOpenChange={(open) => {
          setShowCreateSheet(open)
          if (!open) setEditData(null)
        }}
        editData={editData}
      />

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold">Control Objectives</h2>
          </div>
        </div>
        {edges && edges?.length > 0
          ? edges.map(({ node }) => (
              <ObjectiveItem
                key={node.id}
                node={node}
                canEdit={canEditObjective(node.id)}
                onEdit={(selected) => {
                  setEditData(selected)
                  setShowCreateSheet(true)
                }}
                onUnarchive={handleUnarchive}
                onDelete={handleDelete}
              />
            ))
          : (emptyState ?? <div className="text-base text-muted-foreground">No control objectives found.</div>)}
      </div>
    </div>
  )
}

export default ControlObjectives
