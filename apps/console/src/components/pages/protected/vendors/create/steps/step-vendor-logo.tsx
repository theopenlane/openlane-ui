'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { Loader2 } from 'lucide-react'
import FileUpload from '@/components/shared/file-upload/file-upload'
import { type TUploadedFile } from '@/components/pages/protected/evidence/upload/types/TUploadedFile'
import { SuggestedLogoGrid } from '../../suggested-logo-grid'
import { useImageFallback } from '@/hooks/useImageFallback'
import { fetchFirstLogo } from '@/lib/vendor-logo'
import { type SuggestedLogo, useSuggestedVendorLogos } from '../../hooks/use-suggested-vendor-logos'
import type { EditVendorFormData } from '../../hooks/use-form-schema'

interface StepVendorLogoProps {
  onLogoFileChange: (file: File | null) => void
}

const StepVendorLogo: React.FC<StepVendorLogoProps> = ({ onLogoFileChange }) => {
  const form = useFormContext<EditVendorFormData>()
  const [previewUrls, setPreviewUrls] = useState<readonly string[]>([])
  const preview = useImageFallback(previewUrls)
  const [selectedSuggestionId, setSelectedSuggestionId] = useState<string | null>(null)
  const [isFetchingLogo, setIsFetchingLogo] = useState(false)
  const hasAutoSelectedRef = useRef(false)
  const latestPickRef = useRef(0)

  const vendorName = form.watch('name') ?? ''
  const vendorDisplayName = form.watch('displayName')
  const domains = form.watch('domains')

  const suggestedLogos = useSuggestedVendorLogos({ vendorName, vendorDisplayName, domains })

  const selectFirstLoadable = useCallback(
    async (logos: SuggestedLogo[]) => {
      latestPickRef.current += 1
      const pick = latestPickRef.current
      setIsFetchingLogo(true)

      for (const logo of logos) {
        setSelectedSuggestionId(logo.id)
        setPreviewUrls(logo.previewUrls)
        const file = await fetchFirstLogo(logo.originalUrls).catch(() => null)
        if (latestPickRef.current !== pick) return
        if (file) {
          onLogoFileChange(file)
          setIsFetchingLogo(false)
          return
        }
      }

      setSelectedSuggestionId(null)
      setPreviewUrls([])
      setIsFetchingLogo(false)
    },
    [onLogoFileChange],
  )

  useEffect(() => {
    if (hasAutoSelectedRef.current) return
    const subprocessorLogos = suggestedLogos.filter((logo) => logo.source === 'subprocessor')
    if (subprocessorLogos.length === 0) return
    hasAutoSelectedRef.current = true
    void selectFirstLoadable(subprocessorLogos)
  }, [suggestedLogos, selectFirstLoadable])

  const handleFileUpload = (uploaded: TUploadedFile) => {
    if (!uploaded.file) return
    latestPickRef.current += 1
    hasAutoSelectedRef.current = true
    onLogoFileChange(uploaded.file)
    setPreviewUrls(uploaded.url ? [uploaded.url] : [])
    setSelectedSuggestionId(null)
    setIsFetchingLogo(false)
  }

  const handleSuggestionSelect = (logo: SuggestedLogo) => {
    hasAutoSelectedRef.current = true
    onLogoFileChange(null)
    void selectFirstLoadable([logo])
  }

  return (
    <div className="space-y-5">
      {preview.src && (
        <div className="flex items-center gap-3">
          <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-border bg-background overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.src} onError={preview.onError} alt="Logo preview" className="max-h-full max-w-full object-contain p-1" />
          </div>
          {isFetchingLogo && <Loader2 size={16} className="animate-spin text-muted-foreground" />}
        </div>
      )}

      <SuggestedLogoGrid logos={suggestedLogos} selectedId={selectedSuggestionId} onSelect={handleSuggestionSelect} />

      <div>
        <p className="text-sm font-medium mb-2">Upload Logo</p>
        <FileUpload
          onFileUpload={handleFileUpload}
          acceptedFileTypes={['image/jpeg', 'image/png', 'image/svg+xml']}
          acceptedFileTypesShort={['PNG', 'JPG', 'SVG']}
          maxFileSizeInMb={5}
          multipleFiles={false}
        />
      </div>
    </div>
  )
}

export default StepVendorLogo
