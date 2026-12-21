'use client'
import React, { useMemo } from 'react'
import { Bell } from 'lucide-react'
import { useNotificationsContext } from '@/providers/notifications-provider'
import { NotificationNotificationTopic } from '@repo/codegen/src/schema'
import { useGetAllExports } from '@/lib/graphql-hooks/export'
import { NotificationsPanel } from './notifications-panel'
import { HeaderDropdown, type HeaderPanelProps } from '@/components/shared/header/header-dropdown'
import { elementAnchor } from '@/components/shared/element-anchor/element-anchor'

export default function SystemNotificationTracker({ open, onOpenChange }: HeaderPanelProps) {
  const { notifications } = useNotificationsContext()

  const counts = useMemo(() => {
    const unreadNotifications = notifications.filter((n) => !n.readAt).length
    return {
      total: unreadNotifications,
      hasUnread: unreadNotifications > 0,
    }
  }, [notifications])

  const exportIDs = notifications.flatMap((n) => {
    if (n.topic === NotificationNotificationTopic.EXPORT && n.data?.export_id) {
      return [n.data.export_id as string]
    }
    return []
  })

  const { data: exportData } = useGetAllExports({ where: { idIn: exportIDs }, enabled: exportIDs.length > 0 })

  return (
    <HeaderDropdown open={open} onOpenChange={onOpenChange} label="Notifications" icon={<Bell />} showDot={counts.hasUnread} anchor={elementAnchor('notifications-trigger')}>
      <NotificationsPanel notifications={notifications} unreadCount={counts.total} exportIDs={exportIDs} exportData={exportData} onClose={() => onOpenChange(false)} />
    </HeaderDropdown>
  )
}
