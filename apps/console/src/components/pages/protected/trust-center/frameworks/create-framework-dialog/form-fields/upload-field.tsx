'use client'

import { useEffect, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { Label } from '@theopenlane/ui/label'
import FileUpload from '@/components/shared/file-upload/file-upload'
import { Eye } from 'lucide-react'
import { type TUploadedFile } from '@/components/pages/protected/evidence/upload/types/TUploadedFile'
import { useImageFallback } from '@/hooks/useImageFallback'

export const UploadField = ({ storedLogoSrc }: { storedLogoSrc?: string }) => {
  const { setValue } = useFormContext()

  const [stagedPreview, setStagedPreview] = useState<string | null>(null)
  const preview = useImageFallback([stagedPreview ?? storedLogoSrc])

  const blobUrlRef = useRef<string | null>(null)

  const handleUpload = (uploaded: TUploadedFile) => {
    if (!uploaded?.file) return

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current)
      blobUrlRef.current = null
    }

    const blobUrl = URL.createObjectURL(uploaded.file)
    blobUrlRef.current = blobUrl

    setValue('logoFile', uploaded.file, { shouldDirty: true })
    setStagedPreview(blobUrl)
  }

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current)
      }
    }
  }, [])

  return (
    <div>
      <Label className="mb-2 block text-sm">Logo</Label>

      <div className="flex gap-4">
        <div className="mb-3 flex h-[150px] w-[150px] items-center justify-center rounded-md border">
          {preview.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="Preview" src={preview.src} onError={preview.onError} className="max-h-28 object-contain" />
          ) : (
            <Eye className="h-6 w-6" />
          )}
        </div>

        <div className="w-[300px]">
          <FileUpload
            acceptedFileTypes={['image/jpeg', 'image/png', 'image/svg+xml']}
            acceptedFileTypesShort={['PNG', 'JPG', 'SVG']}
            maxFileSizeInMb={5}
            multipleFiles={false}
            onFileUpload={handleUpload}
          />
        </div>
      </div>
    </div>
  )
}
