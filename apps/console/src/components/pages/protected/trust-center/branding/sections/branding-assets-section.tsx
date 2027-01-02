'use client'

import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { AssetInputGroup } from './asset-input-group'
import { useFormContext } from 'react-hook-form'
import { type BrandFormValues } from '../brand-schema'
import { useMemo, useState, useEffect } from 'react'
import { type TUploadedFile } from '../../../evidence/upload/types/TUploadedFile'
import { useGetTrustCenter } from '@/lib/graphql-hooks/trust-center'
import { normalizeUrl } from '@/utils/normalizeUrl'
import { storedLogoUrl } from '@/lib/stored-image'
import { fedrampAnchor } from '../../shared/fedramp-guidance'

export enum InputTypeEnum {
  URL = 'url',
  FILE = 'file',
}

interface BrandingAssetsSectionProps {
  isReadOnly: boolean
  warning?: React.ReactNode
}

export const BrandingAssetsSection = ({ isReadOnly, warning }: BrandingAssetsSectionProps) => {
  const { watch, setValue } = useFormContext<BrandFormValues>()
  const { data } = useGetTrustCenter()
  const [isImageValidSize, setIsImageValidSize] = useState<boolean | null>(null)
  const trustCenter = data?.trustCenters?.edges?.[0]?.node
  const previewSetting = trustCenter?.previewSetting
  const setting = trustCenter?.setting

  const [logoInputType, setLogoInputType] = useState<InputTypeEnum>(InputTypeEnum.FILE)
  const [faviconInputType, setFaviconInputType] = useState<InputTypeEnum>(InputTypeEnum.FILE)

  const formValues = watch()
  const shownSetting = isReadOnly ? setting : previewSetting
  const logoRemoteURL = isReadOnly ? setting?.logoRemoteURL : formValues.logoRemoteURL
  const faviconRemoteURL = isReadOnly ? setting?.faviconRemoteURL : formValues.faviconRemoteURL

  const stagedLogoUrl = useMemo(() => (!isReadOnly && formValues.logoFile ? URL.createObjectURL(formValues.logoFile) : null), [isReadOnly, formValues.logoFile])
  const stagedFaviconUrl = useMemo(() => (!isReadOnly && formValues.faviconFile ? URL.createObjectURL(formValues.faviconFile) : null), [isReadOnly, formValues.faviconFile])
  const logoPreviews = stagedLogoUrl ? [stagedLogoUrl] : [storedLogoUrl(shownSetting?.logoFile?.id, 'original'), normalizeUrl(logoRemoteURL)]
  const faviconPreviews = stagedFaviconUrl ? [stagedFaviconUrl] : [storedLogoUrl(shownSetting?.faviconFile?.id, 'original'), normalizeUrl(faviconRemoteURL)]

  useEffect(
    () => () => {
      if (stagedLogoUrl) URL.revokeObjectURL(stagedLogoUrl)
    },
    [stagedLogoUrl],
  )

  useEffect(
    () => () => {
      if (stagedFaviconUrl) URL.revokeObjectURL(stagedFaviconUrl)
    },
    [stagedFaviconUrl],
  )

  const handleUpload = (type: 'logo' | 'favicon', uploadedFile: TUploadedFile) => {
    if (!uploadedFile.file || isReadOnly) return

    if (type === 'logo') {
      setValue('logoFile', uploadedFile.file, { shouldDirty: true })
      setValue('logoRemoteURL', '', { shouldDirty: true })
    } else {
      const isValidSize =
        uploadedFile.width !== undefined && uploadedFile.height !== undefined && uploadedFile.width >= 32 && uploadedFile.height >= 32 && uploadedFile.width <= 120 && uploadedFile.height <= 120
      setIsImageValidSize(isValidSize)
      setValue('faviconFile', uploadedFile.file, { shouldDirty: true })
      setValue('faviconRemoteURL', '', { shouldDirty: true })
    }
  }

  return (
    <Card>
      <CardContent>
        {warning}

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <p className="text-base font-medium leading-6">Brand</p>
            <p className="text-sm text-inverted-muted-foreground font-medium leading-6">Upload your logo and favicon to brand your Trust Center.</p>
          </div>

          <div id={fedrampAnchor('logo')} className="scroll-mt-40">
            <AssetInputGroup
              label="Logo"
              previewSources={logoPreviews}
              link={logoRemoteURL ?? ''}
              setLink={(v) => {
                if (isReadOnly) return
                setValue('logoRemoteURL', v, { shouldDirty: true })
              }}
              onUpload={(file) => handleUpload('logo', file)}
              inputType={logoInputType}
              setInputType={isReadOnly ? () => {} : setLogoInputType}
              isReadOnly={isReadOnly}
              fileConfigs={{
                types: ['image/jpeg', 'image/png', 'image/svg+xml'],
                shortTypes: ['PNG', 'JPG', 'SVG'],
                maxSize: 5,
              }}
              enableCrop
            />
          </div>

          <div className="border-b my-2" />

          <AssetInputGroup
            label="Favicon"
            previewSources={faviconPreviews}
            link={faviconRemoteURL ?? ''}
            setLink={(v) => {
              if (isReadOnly) return
              setValue('faviconRemoteURL', v, { shouldDirty: true })
            }}
            onUpload={(file) => handleUpload('favicon', file)}
            inputType={faviconInputType}
            setInputType={isReadOnly ? () => {} : setFaviconInputType}
            isReadOnly={isReadOnly}
            fileConfigs={{
              types: ['image/x-icon', 'image/png', 'image/jpeg', 'image/vnd.microsoft.icon'],
              shortTypes: ['ICO', 'PNG', 'JPG'],
              maxSize: 1,
              note: 'Recommended size: 32x32 or 64x64 · Max dimensions: 120x120',
            }}
            isImageValidSize={isImageValidSize}
          />
        </div>
      </CardContent>
    </Card>
  )
}
