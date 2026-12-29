'use client'

import React, { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { Button } from '@theopenlane/ui/button'
import { Loader2 } from 'lucide-react'
import FileUpload from '@/components/shared/file-upload/file-upload'
import { type TUploadedFile } from '@/components/pages/protected/evidence/upload/types/TUploadedFile'
import { useImageFallback } from '@/hooks/useImageFallback'
import { useNotification } from '@/hooks/useNotification'
import { type SuggestedLogo, useSuggestedVendorLogos } from './hooks/use-suggested-vendor-logos'
import { SuggestedLogoGrid } from './suggested-logo-grid'
import { fetchFirstLogo } from '@/lib/vendor-logo'

interface VendorLogoDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  vendorName: string
  vendorDisplayName?: string
  domains?: string[]
  onLogoSelect: (file: File) => Promise<void>
  isLoading?: boolean
}

export const VendorLogoDialog: React.FC<VendorLogoDialogProps> = ({ open, onOpenChange, vendorName, vendorDisplayName, domains, onLogoSelect, isLoading }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadPreview, setUploadPreview] = useState<string | null>(null)
  const [selectedSuggestion, setSelectedSuggestion] = useState<SuggestedLogo | null>(null)
  const preview = useImageFallback(selectedSuggestion?.previewUrls ?? [uploadPreview])
  const [saving, setSaving] = useState(false)
  const { errorNotification } = useNotification()

  const suggestedLogos = useSuggestedVendorLogos({ vendorName, vendorDisplayName, domains, enabled: open })

  useEffect(() => {
    if (!open) {
      setSelectedFile(null)
      setUploadPreview(null)
      setSelectedSuggestion(null)
    }
  }, [open])

  const handleFileUpload = (uploaded: TUploadedFile) => {
    setSelectedFile(uploaded.file ?? null)
    setUploadPreview(uploaded.url ?? null)
    setSelectedSuggestion(null)
  }

  const handleSuggestionSelect = (logo: SuggestedLogo) => {
    setSelectedSuggestion(logo)
    setSelectedFile(null)
  }

  const hasSelection = selectedFile !== null || selectedSuggestion !== null

  const handleSave = async () => {
    setSaving(true)
    try {
      let file = selectedFile
      if (!file && selectedSuggestion) {
        try {
          file = await fetchFirstLogo(selectedSuggestion.originalUrls)
        } catch {
          errorNotification({ title: 'Failed to add logo', description: 'The selected logo could not be loaded. Please try another logo or upload a file.' })
          return
        }
      }
      if (file) {
        await onLogoSelect(file)
        onOpenChange(false)
      }
    } finally {
      setSaving(false)
    }
  }

  const isBusy = isLoading || saving

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Add Logo</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {preview.src && (
            <div className="flex">
              <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-border bg-background overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview.src} onError={preview.onError} alt="Logo preview" className="max-h-full max-w-full object-contain p-1" />
              </div>
            </div>
          )}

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

          <SuggestedLogoGrid logos={suggestedLogos} selectedId={selectedSuggestion?.id ?? null} onSelect={handleSuggestionSelect} />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSave} disabled={!hasSelection || isBusy}>
            {isBusy ? (
              <>
                <Loader2 size={16} className="animate-spin mr-2" />
                Saving...
              </>
            ) : (
              'Save'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
