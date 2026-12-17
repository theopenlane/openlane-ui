'use client'

import { headerStyles } from './header.styles'
import { UserMenu } from '@/components/shared/user-menu/user-menu'
import { BreadcrumbNavigation } from '@/components/shared/breadcrumb-nav/breadcrumb'
import { sidebarStyles } from '../sidebar/sidebar.styles'
import { useSidebar } from '@/hooks/useSidebar'
import React, { useState } from 'react'
import { usePathname } from 'next/navigation'
import { ONBOARDING_ROUTE } from '@/constants'
import { WhatsNew } from '@/components/shared/whats-new/whats-new'
import SystemNotificationTracker from '@/components/shared/SystemNotification/SystemNotification.tsx'

type ActivePanel = 'whats-new' | 'notifications' | 'user-menu' | null

export default function Header() {
  const { isOpen } = useSidebar()
  const [status] = useState(false)
  const [activePanel, setActivePanel] = useState<ActivePanel>(null)

  const panelProps = (panel: Exclude<ActivePanel, null>) => ({
    open: activePanel === panel,
    onOpenChange: (open: boolean) => setActivePanel((current) => (open ? panel : current === panel ? null : current)),
  })

  const path = usePathname()
  const { header, nav, userNav } = headerStyles()
  const { expandNav } = sidebarStyles({
    status,
    isOpen,
  })

  if (path === ONBOARDING_ROUTE) {
    return (
      <div className={header()}>
        <nav className={nav()}>
          <div className="flex justify-start items-center"></div>
          <div className={userNav()}>
            <UserMenu {...panelProps('user-menu')} />
          </div>
        </nav>
      </div>
    )
  }

  return (
    <>
      <div className={header()}>
        <nav className={nav()}>
          <div className={expandNav({ isOpen: !isOpen, className: 'min-w-0 overflow-x-clip' })}>
            <div className="flex justify-start items-center">
              <div className="pl-2.5">
                <BreadcrumbNavigation />
              </div>
            </div>
          </div>

          <div className={userNav()}>
            <WhatsNew {...panelProps('whats-new')} />
            <SystemNotificationTracker {...panelProps('notifications')} />
            <UserMenu {...panelProps('user-menu')} />
          </div>
        </nav>
      </div>
    </>
  )
}
