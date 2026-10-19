'use client'

import React from 'react'
import { z } from 'zod'
import { responsibilityFieldSchema } from '@/components/shared/crud-base/form-fields/responsibility-field-utils'
import type { StepConfig } from '@/components/shared/crud-base/types'
import StepVendorCatalog from './step-vendor-catalog'
import StepVendorInfo from './step-vendor-info'
import StepVendorLogo from './step-vendor-logo'
import StepOwnership from './step-ownership'
import StepSecurity from './step-security'
import StepUploadImport from './step-upload-import'

export const createVendorSteps = (onStagedFilesChange: (files: File[]) => void, onExistingFileIdsChange: (fileIds: string[]) => void, onLogoFileChange: (file: File | null) => void): StepConfig[] => [
  {
    id: 'catalog',
    label: 'Find Vendor',
    schema: z.object({}),
    nextLabel: 'Create Manually',
    render: () => <StepVendorCatalog />,
  },
  {
    id: 'vendor-info',
    label: 'Vendor Info',
    schema: z.object({
      name: z.string().min(1, 'Name is required'),
      displayName: z.string().optional(),
      domains: z.array(z.string()).optional(),
      description: z.custom().optional(),
      status: z.string().optional(),
      environmentName: z.string().optional(),
      scopeName: z.string().optional().nullable(),
    }),
    render: () => <StepVendorInfo />,
  },
  {
    id: 'vendor-logo',
    label: 'Logo',
    schema: z.object({}),
    render: () => <StepVendorLogo onLogoFileChange={onLogoFileChange} />,
  },
  {
    id: 'ownership',
    label: 'Ownership',
    schema: z.object({
      internalOwner: responsibilityFieldSchema,
      reviewedBy: responsibilityFieldSchema,
    }),
    render: () => <StepOwnership />,
  },
  {
    id: 'security',
    label: 'Security',
    schema: z.object({
      hasSoc2: z.boolean().optional(),
      soc2PeriodEnd: z.string().optional(),
      ssoEnforced: z.boolean().optional(),
      mfaSupported: z.boolean().optional(),
      mfaEnforced: z.boolean().optional(),
    }),
    render: () => <StepSecurity />,
  },
  {
    id: 'upload-import',
    label: 'Documents',
    schema: z.object({
      contactIDs: z.array(z.string()).optional(),
    }),
    render: () => <StepUploadImport onStagedFilesChange={onStagedFilesChange} onExistingFileIdsChange={onExistingFileIdsChange} />,
  },
]
