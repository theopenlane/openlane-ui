'use client'

import React from 'react'
import { useStoredFileUrl } from '@/lib/graphql-hooks/stored-image'
import { VendorLogo } from './vendor-logo'

export const StoredVendorLogo = ({ name, logoFileId }: { name: string; logoFileId?: string | null }) => {
  const logoUrl = useStoredFileUrl(logoFileId)
  return <VendorLogo name={name} logoUrl={logoUrl} />
}
