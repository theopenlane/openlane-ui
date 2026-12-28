'use client'

import React from 'react'
import { storedLogoUrl } from '@/lib/stored-image'
import { VendorLogo } from './vendor-logo'

export const StoredVendorLogo = ({ name, logoFileId }: { name: string; logoFileId?: string | null }) => <VendorLogo name={name} logoUrl={storedLogoUrl(logoFileId)} />
