'use client'

import React from 'react'
import { useVendorLogoUrl } from '@/lib/graphql-hooks/vendor-logo'
import { VendorLogo } from './vendor-logo'

const LoadedVendorLogo = ({ name, logoFileId }: { name: string; logoFileId: string }) => <VendorLogo name={name} logoUrl={useVendorLogoUrl(logoFileId)} />

export const StoredVendorLogo = ({ name, logoFileId }: { name: string; logoFileId?: string | null }) =>
  logoFileId ? <LoadedVendorLogo name={name} logoFileId={logoFileId} /> : <VendorLogo name={name} />
