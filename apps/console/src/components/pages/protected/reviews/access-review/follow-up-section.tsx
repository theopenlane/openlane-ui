'use client'

import React, { useId, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import { CalendarPopover } from '@theopenlane/ui/calendar-popover'
import { Card } from '@theopenlane/ui/cardpanel'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { UNASSIGNED } from '@/components/pages/protected/tasks/hooks/use-editable-field-form-schema'
import { sessionReviewerUserId } from '@/components/pages/protected/reviews/review-responsibility'
import { useGetOrgMemberNames } from '@/lib/graphql-hooks/member'
import { type TFollowUpItem } from './access-review-accounts'
import { type TAccessFollowUp } from './access-review-follow-up'

type TFollowUpSectionProps = {
  title: string
  items: TFollowUpItem[]
  value: TAccessFollowUp
  onChange: (value: TAccessFollowUp) => void
}

const FollowUpItems = React.memo(({ items }: { items: TFollowUpItem[] }) => (
  <ul className="flex max-h-80 list-disc flex-col gap-1.5 overflow-y-auto pl-5 text-sm">
    {items.map(({ id, text }) => (
      <li key={id} className="break-words">
        {text}
      </li>
    ))}
  </ul>
))
FollowUpItems.displayName = 'FollowUpItems'

export const FollowUpSection: React.FC<TFollowUpSectionProps> = ({ title, items, value, onChange }) => {
  const assigneeLabelId = useId()
  const dueLabelId = useId()
  const { data: session } = useSession()
  const { users } = useGetOrgMemberNames({})
  const currentUserId = sessionReviewerUserId(session)
  const currentUserName = session?.user?.name || 'Me'
  const assigneeOptions = useMemo(() => {
    const options = users.map(({ id, displayName }) => ({ value: id, label: displayName }))
    return currentUserId && !options.some(({ value: id }) => id === currentUserId) ? [{ value: currentUserId, label: currentUserName }, ...options] : options
  }, [currentUserId, currentUserName, users])

  if (items.length === 0) return <p className="text-sm text-muted-foreground">No access changes to apply, so no task will be created.</p>

  return (
    <Card className="flex flex-col gap-3 p-4">
      <p className="font-medium">{title}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <span id={assigneeLabelId} className="text-sm">
            Assignee
          </span>
          <Select value={value.assigneeID ?? UNASSIGNED} onValueChange={(assigneeID) => onChange({ ...value, assigneeID: assigneeID === UNASSIGNED ? undefined : assigneeID })}>
            <SelectTrigger className="w-full" aria-labelledby={assigneeLabelId}>
              <SelectValue placeholder="Assignee" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNASSIGNED}>Not Assigned</SelectItem>
              {assigneeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <span id={dueLabelId} className="text-sm">
            Due date
          </span>
          <CalendarPopover defaultValue={value.due} onChange={(due) => onChange({ ...value, due })} aria-labelledby={dueLabelId} />
        </div>
      </div>
      <FollowUpItems items={items} />
    </Card>
  )
}
