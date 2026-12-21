'use client'

import React, { useCallback, useState } from 'react'
import { Newspaper } from 'lucide-react'
import { elementAnchor } from '@/components/shared/element-anchor/element-anchor'
import { HeaderDropdown, type HeaderPanelProps } from '@/components/shared/header/header-dropdown'
import { Link } from '@/components/shared/link/link'
import { SkeletonRows } from '@/components/shared/skeleton/skeleton-rows'
import { CHANGELOG_URL } from '@/constants'
import { useChangelogEntries } from '@/lib/query-hooks/changelog'
import { addSeenChangelogGuids, getSeenChangelogGuids } from '@/lib/storage/whats-new-seen'
import { WhatsNewHeader, WhatsNewList } from './whats-new-list'

export const WhatsNew = ({ open, onOpenChange }: HeaderPanelProps) => {
  const { data: entries = [], isPending } = useChangelogEntries()
  const [seenGuids, setSeenGuids] = useState(getSeenChangelogGuids)

  const unseenGuids = entries.map((entry) => entry.guid).filter((guid) => !seenGuids.includes(guid))

  const markSeen = useCallback((guids: string[]) => {
    setSeenGuids(addSeenChangelogGuids(guids))
  }, [])

  return (
    <HeaderDropdown open={open} onOpenChange={onOpenChange} label="What's new" icon={<Newspaper />} showDot={unseenGuids.length > 0} anchor={elementAnchor('whats-new-trigger')}>
      {entries.length > 0 ? (
        <WhatsNewList entries={entries} unseenGuids={unseenGuids} onSeen={markSeen} />
      ) : (
        <>
          <WhatsNewHeader />
          <div className="flex flex-col gap-1 p-2">
            {isPending ? <SkeletonRows count={3} height={56} /> : <p className="px-4 py-8 text-center text-sm text-muted-foreground">Recent updates aren&apos;t available right now.</p>}
          </div>
        </>
      )}

      <div className="border-t">
        <Link href={CHANGELOG_URL} newTab onClick={() => onOpenChange(false)} className="flex justify-between p-4 text-xs font-medium text-muted-foreground hover:text-hyperlink">
          View all changes
        </Link>
      </div>
    </HeaderDropdown>
  )
}
