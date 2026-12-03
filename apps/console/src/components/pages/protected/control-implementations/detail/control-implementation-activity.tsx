'use client'

import React, { useMemo } from 'react'
import { Accordion, AccordionContent, AccordionItem } from '@radix-ui/react-accordion'
import { type TaskWhereInput } from '@repo/codegen/src/schema'
import ActivityAccordionTrigger from '@/components/shared/crud-base/tabs/activity-accordion-trigger'
import CommentsSection from '@/components/shared/comments/comments-section'
import ActivityTasksSection from '@/components/pages/protected/controls/tabs/activity/activity-tasks-section'
import { useControlImplementationComments } from '@/lib/graphql-hooks/control-implementation'

type TControlImplementationActivityProps = {
  controlImplementationId: string
}

const ControlImplementationActivity: React.FC<TControlImplementationActivityProps> = ({ controlImplementationId }) => {
  const taskFilter = useMemo<TaskWhereInput>(() => ({ hasControlImplementationsWith: [{ id: controlImplementationId }] }), [controlImplementationId])
  const comments = useControlImplementationComments(controlImplementationId)

  return (
    <Accordion type="multiple" defaultValue={['tasks', 'comments']} className="w-full space-y-4">
      <AccordionItem value="tasks" className="border-b border-border pb-4 last:border-b-0">
        <ActivityAccordionTrigger label="Tasks" />
        <AccordionContent className="pt-4">
          <ActivityTasksSection associationFilter={taskFilter} emptyDescription="Use tasks to track work related to this implementation. Add a task to get started." />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="comments" className="border-b border-border pb-4 last:border-b-0">
        <ActivityAccordionTrigger label="Comments" count={comments.isLoading || comments.error ? undefined : comments.totalCount} />
        <AccordionContent className="pt-4">
          <CommentsSection {...comments} showHeading={false} />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

export default ControlImplementationActivity
