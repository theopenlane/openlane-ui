import React, { useEffect, useState } from 'react'
import NextLink from 'next/link'
import { Badge } from '@theopenlane/ui/badge'
import { cn } from '@theopenlane/ui/lib/utils'
import { HeaderDropdownTitle } from '@/components/shared/header/header-dropdown'
import type { ChangelogEntry } from '@/types/changelog'
import { utcMonthAndDay } from '@/utils/date'

export const WhatsNewHeader = ({ newCount = 0 }: { newCount?: number }) => (
  <div className="p-4 pb-2">
    <HeaderDropdownTitle count={newCount}>What&apos;s new</HeaderDropdownTitle>
    <p className="text-xs text-muted-foreground">Highlights from the Openlane changelog</p>
  </div>
)

type WhatsNewListProps = {
  entries: ChangelogEntry[]
  unseenGuids: string[]
  onSeen: (guids: string[]) => void
}

export const WhatsNewList = ({ entries, unseenGuids, onSeen }: WhatsNewListProps) => {
  const [newGuids] = useState(unseenGuids)

  useEffect(() => {
    onSeen(entries.map((entry) => entry.guid))
  }, [entries, onSeen])

  return (
    <>
      <WhatsNewHeader newCount={newGuids.length} />
      <ul className="custom-scrollbar flex flex-col gap-1 overflow-y-auto p-2">
        {entries.map((entry) => (
          <li key={entry.guid}>
            <WhatsNewRow entry={entry} isNew={newGuids.includes(entry.guid)} />
          </li>
        ))}
      </ul>
    </>
  )
}

const WhatsNewRow = ({ entry, isNew }: { entry: ChangelogEntry; isNew: boolean }) => {
  const { month, day } = utcMonthAndDay(entry.publishedAt)

  return (
    <NextLink
      href={entry.link}
      target="_blank"
      rel="noopener noreferrer"
      prefetch={false}
      className={cn('flex items-center gap-3 rounded-md p-2 transition-colors hover:bg-accent/50', isNew && 'bg-accent/20')}
    >
      <time dateTime={entry.publishedAt} className="flex size-10 shrink-0 flex-col items-center justify-center rounded-md border bg-secondary">
        <span className="text-[10px] uppercase leading-none text-muted-foreground">{month}</span>
        <span className="text-sm font-semibold leading-tight">{day}</span>
      </time>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium wrap-break-word">{entry.title}</p>
        {entry.tags.length > 0 && <p className="text-xs text-muted-foreground">{entry.tags.join(' · ')}</p>}
      </div>
      {isNew && <Badge variant="blue">New</Badge>}
    </NextLink>
  )
}
