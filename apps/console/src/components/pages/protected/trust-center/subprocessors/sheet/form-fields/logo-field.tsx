'use client'

import React, { useEffect, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { Eye } from 'lucide-react'
import { Label } from '@theopenlane/ui/label'
import { Input } from '@theopenlane/ui/input'
import { RadioGroup, RadioGroupItem } from '@theopenlane/ui/radio-group'
import FileUpload from '@/components/shared/file-upload/file-upload'
import { type TUploadedFile } from '@/components/pages/protected/evidence/upload/types/TUploadedFile'
import { useImageFallback } from '@/hooks/useImageFallback'
import { normalizeUrl } from '@/utils/normalizeUrl'
import { FormMessage } from '@theopenlane/ui/form'

interface Props {
  onFileUpload: (file: TUploadedFile) => void
  isEditing: boolean
  storedLogoSrc?: string
}

export const LogoField = ({ onFileUpload, isEditing, storedLogoSrc }: Props) => {
  const {
    watch,
    setValue,
    register,
    formState: { errors },
  } = useFormContext()

  const [preview, setPreview] = useState<string | null>(null)
  const logoFile = watch('logoFile')
  const logoUrl = watch('logoUrl')
  const uploadMode = watch('uploadMode') || 'file'

  useEffect(() => {
    if (uploadMode === 'file' && logoFile instanceof File) {
      const objectUrl = URL.createObjectURL(logoFile)
      setPreview(objectUrl)
      return () => URL.revokeObjectURL(objectUrl)
    } else {
      setPreview(null)
    }
  }, [logoFile, uploadMode])

  const previewImage = useImageFallback([preview ?? (normalizeUrl(logoUrl) || storedLogoSrc)])

  return (
    <div className="space-y-4">
      {isEditing && (
        <RadioGroup defaultValue="file" value={uploadMode} onValueChange={(value) => setValue('uploadMode', value, { shouldDirty: true })} className="flex gap-4">
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="file" id="file" />
            <Label htmlFor="file" className="font-normal cursor-pointer">
              Upload File
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="url" id="url" />
            <Label htmlFor="url" className="font-normal cursor-pointer">
              Enter URL
            </Label>
          </div>
        </RadioGroup>
      )}

      <div className="flex gap-7 pt-2">
        <div>
          <Label className="mb-2 block text-sm"> {isEditing ? 'Preview' : 'Logo'}</Label>
          <div className="flex h-[110px] w-[110px] items-center justify-center rounded-md border border-muted bg-background overflow-hidden">
            {previewImage.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewImage.src} alt="Logo preview" className="max-h-24 object-contain p-2" onError={previewImage.onError} />
            ) : (
              <div className="flex flex-col items-center gap-1 text-muted-foreground">
                <Eye className="h-6 w-6" />
                <span className="text-[10px]">No Image</span>
              </div>
            )}
          </div>
        </div>

        {isEditing && (
          <div className="flex-1">
            {uploadMode === 'file' ? (
              <>
                <Label className="mb-2 block text-sm">Upload Logo</Label>
                <FileUpload
                  onFileUpload={onFileUpload}
                  acceptedFileTypes={['image/jpeg', 'image/png', 'image/svg+xml']}
                  acceptedFileTypesShort={['PNG', 'JPG', 'SVG']}
                  maxFileSizeInMb={5}
                  multipleFiles={false}
                />
                <FormMessage error={errors.logoFile} />
              </>
            ) : (
              <>
                <Label className="mb-2 block text-sm">Logo URL</Label>
                <Input {...register('logoUrl')} placeholder="https://example.com/logo.png" className="w-full" />
                <FormMessage error={errors.logoUrl} />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
