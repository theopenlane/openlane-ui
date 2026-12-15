'use client'

import React, { use, useEffect, useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { PersonalAccessTokenTable } from './table/personal-access-tokens-table'
import { ConnectedAppsTable } from './connected-apps/connected-apps-table'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { PageHeading } from '@theopenlane/ui/page-heading'

const PAGE_CONFIG = [
  {
    match: '/api-tokens',
    heading: 'API Tokens',
    crumbHref: '/developers/api-tokens',
    Table: PersonalAccessTokenTable,
  },
  {
    match: '/personal-access-tokens',
    heading: 'Personal Access Tokens',
    crumbHref: '/developers/personal-access-tokens',
    Table: PersonalAccessTokenTable,
  },
  {
    match: '/connected-apps',
    heading: 'Connected apps',
    crumbHref: '/developers/connected-apps',
    Table: ConnectedAppsTable,
  },
]

const DevelopersPage: React.FC = () => {
  const { setCrumbs } = use(BreadcrumbContext)
  const path = usePathname()

  const { heading, crumbHref, Table } = useMemo(() => {
    const config = PAGE_CONFIG.find((c) => path.includes(c.match))
    return config ?? PAGE_CONFIG[1]
  }, [path])

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Developers', href: crumbHref },
      { label: heading, href: crumbHref },
    ])
  }, [setCrumbs, heading, crumbHref])

  return (
    <div>
      <PageHeading heading={heading} />
      <Table />
    </div>
  )
}

export default DevelopersPage
