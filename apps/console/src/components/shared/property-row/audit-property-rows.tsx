'use client'

import React from 'react'
import { CalendarCheck2, CalendarClock, UserRoundCheck, UserRoundPen } from 'lucide-react'
import { AuthorCell } from '@/components/shared/user-display/author-cell'
import { useAuthorMaps } from '@/lib/graphql-hooks/authors'
import { formatDate, formatTimeSince } from '@/utils/date'
import { PropertyRow } from './property-row'

export type TAuditRecord = {
  updatedAt: string | null | undefined
  updatedBy: string | null | undefined
  createdAt: string | null | undefined
  createdBy: string | null | undefined
}

type TAuditPropertyRowsProps = {
  record: TAuditRecord
  showAuthors?: boolean
}

export const AuditPropertyRows: React.FC<TAuditPropertyRowsProps> = ({ record: { updatedAt, updatedBy, createdAt, createdBy }, showAuthors = true }) => {
  const { authorMaps } = useAuthorMaps(showAuthors ? [updatedBy, createdBy] : [])

  return (
    <>
      <PropertyRow icon={<CalendarClock size={16} />} label="Updated">
        {updatedAt && formatTimeSince(updatedAt)}
      </PropertyRow>
      {showAuthors && (
        <PropertyRow icon={<UserRoundPen size={16} />} label="Updated By">
          {updatedBy && <AuthorCell id={updatedBy} {...authorMaps} />}
        </PropertyRow>
      )}
      <PropertyRow icon={<CalendarCheck2 size={16} />} label="Created">
        {createdAt && formatDate(createdAt)}
      </PropertyRow>
      {showAuthors && (
        <PropertyRow icon={<UserRoundCheck size={16} />} label="Created By">
          {createdBy && <AuthorCell id={createdBy} {...authorMaps} />}
        </PropertyRow>
      )}
    </>
  )
}
