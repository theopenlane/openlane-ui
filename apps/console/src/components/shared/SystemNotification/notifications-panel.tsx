import React, { useMemo } from 'react'
import Link from 'next/link'
import { Bell, CheckCheck } from 'lucide-react'
import { HeaderDropdownTitle } from '@/components/shared/header/header-dropdown'
import { type useGetAllExports } from '@/lib/graphql-hooks/export'
import { type Notification } from '@/lib/graphql-hooks/websocket/use-websocket-notifications'
import { useNotificationsContext } from '@/providers/notifications-provider'
import { ExportRow } from './export-row'
import { NOTIFICATIONS_PAGE_HREF } from './notification-redirect'
import { NotificationRow } from './notification-row'

type NotificationsPanelProps = {
  notifications: Notification[]
  unreadCount: number
  exportIDs: string[]
  exportData: ReturnType<typeof useGetAllExports>['data']
  onClose: () => void
}

export const NotificationsPanel = ({ notifications, unreadCount, exportIDs, exportData, onClose }: NotificationsPanelProps) => {
  const { markAsRead, markAllAsRead } = useNotificationsContext()

  const sortedNotifications = useMemo(() => {
    return [...notifications].sort((a, b) => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [notifications])

  return (
    <>
      <div className="flex items-center justify-between p-4 pb-2">
        <HeaderDropdownTitle count={unreadCount}>Notifications</HeaderDropdownTitle>

        {unreadCount > 0 && (
          <button onClick={markAllAsRead} className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-hyperlink transition-colors">
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all as read
          </button>
        )}
      </div>

      <div className="overflow-y-auto p-2 custom-scrollbar">
        <div className="flex flex-col gap-1">
          {sortedNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <div className="mb-3 rounded-full bg-muted p-3">
                <Bell className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium">All caught up!</p>
              <p className="text-xs text-muted-foreground">No new notifications at the moment.</p>
            </div>
          ) : (
            <>
              {sortedNotifications.map((n) =>
                exportIDs.includes(n.data?.export_id) ? (
                  <ExportRow key={n.id} notification={n} exportData={exportData?.exports.edges?.find((e) => e?.node?.id === n.data?.export_id)?.node} onRead={markAsRead} />
                ) : (
                  <NotificationRow key={n.id} notification={n} onRead={markAsRead} onNavigate={onClose} />
                ),
              )}
            </>
          )}
        </div>
      </div>

      <div className="border-t p-3 flex justify-center">
        <Link href={NOTIFICATIONS_PAGE_HREF} onClick={onClose} className="text-xs font-medium text-muted-foreground hover:text-hyperlink transition-colors">
          View All
        </Link>
      </div>
    </>
  )
}
