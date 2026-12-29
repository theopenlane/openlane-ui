'use client'

import { useState } from 'react'
import FileUpload from '@/components/shared/file-upload/file-upload'
import { Label } from '@theopenlane/ui/label'
import UrlInput from '../../shared/url-input'
import { Eye } from 'lucide-react'
import { type TUploadedFile } from '../../../evidence/upload/types/TUploadedFile'
import { InputTypeEnum } from './branding-assets-section'
import { Callout } from '@/components/shared/callout/callout'
import { type TImageSource, useImageFallback } from '@/hooks/useImageFallback'
import { ImageCropDialog } from '@/components/shared/image-crop-dialog/image-crop-dialog'

interface FileConfigs {
  types: string[]
  shortTypes: string[]
  maxSize: number
  note?: string
}

const SKIP_CROP_TYPES = ['image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon']

interface AssetInputGroupProps {
  label: string
  previewSources: readonly TImageSource[]
  link: string
  setLink: (val: string) => void
  onUpload: (uploadedFile: TUploadedFile) => void
  inputType: InputTypeEnum
  setInputType: (type: InputTypeEnum) => void
  isReadOnly: boolean
  fileConfigs: FileConfigs
  isImageValidSize?: boolean | null
  enableCrop?: boolean
}

export const AssetInputGroup = ({ label, previewSources, link, setLink, onUpload, inputType, setInputType, isReadOnly, fileConfigs, isImageValidSize, enableCrop }: AssetInputGroupProps) => {
  const preview = useImageFallback(previewSources)
  const [cropDialogOpen, setCropDialogOpen] = useState(false)
  const [imageToCrop, setImageToCrop] = useState<string | null>(null)
  const [pendingUpload, setPendingUpload] = useState<TUploadedFile | null>(null)

  const options = [
    { label: 'Upload File', value: InputTypeEnum.FILE },
    { label: 'Enter URL', value: InputTypeEnum.URL },
  ]

  const handleFileUpload = (uploadedFile: TUploadedFile) => {
    if (!enableCrop || !uploadedFile.file || SKIP_CROP_TYPES.includes(uploadedFile.file.type)) {
      onUpload(uploadedFile)
      return
    }

    if (uploadedFile.url) {
      setImageToCrop(uploadedFile.url)
      setPendingUpload(uploadedFile)
      setCropDialogOpen(true)
    }
  }

  const handleCropComplete = (croppedFile: File) => {
    const croppedUpload: TUploadedFile = {
      name: croppedFile.name,
      size: croppedFile.size,
      url: URL.createObjectURL(croppedFile),
      type: 'file',
      file: croppedFile,
    }
    onUpload(croppedUpload)
    setPendingUpload(null)
    setImageToCrop(null)
  }

  const handleCropClose = () => {
    setCropDialogOpen(false)
    setPendingUpload(null)
    setImageToCrop(null)
  }

  const outputFileName = pendingUpload?.file?.type === 'image/png' ? 'logo.png' : 'logo.jpg'

  return (
    <div className="flex flex-col">
      <p className="mb-2 font-medium">{label}</p>
      <div className="flex gap-7">
        <div>
          <Label className="mb-2 block text-sm">Preview</Label>
          <div className="flex h-[150px] w-[150px] items-center justify-center rounded-md border bg-muted/10">
            {preview.src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.src} onError={preview.onError} alt={`${label} preview`} className="max-h-28 max-w-[130px] object-contain" />
            ) : (
              <Eye className="h-6 w-6 text-muted-foreground" />
            )}
          </div>

          {isImageValidSize === false && (
            <Callout className="w-[300px] mt-5" variant="warning" title="File size">
              <p className="text-sm">This favicon exceeds recommended dimensions and may not display correctly or at all in some browsers. Recommended size: 32x32 or 64x64.</p>
            </Callout>
          )}
        </div>

        {!isReadOnly && (
          <div className="flex-1">
            {inputType === InputTypeEnum.FILE ? (
              <>
                <Label className="block text-sm mb-2">Upload</Label>
                <div className="w-full max-w-[417px]">
                  <FileUpload
                    acceptedFileTypes={fileConfigs.types}
                    onFileUpload={handleFileUpload}
                    acceptedFileTypesShort={fileConfigs.shortTypes}
                    maxFileSizeInMb={fileConfigs.maxSize}
                    multipleFiles={false}
                    note={fileConfigs.note}
                  />
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-2 mt-6">
                <Label className="text-sm">URL</Label>
                <UrlInput disabled={isReadOnly} className="w-full" value={link} onChange={setLink} />
              </div>
            )}

            <div className="flex gap-6 mt-5">
              {options.map((option) => (
                <label key={option.value} className={`flex items-center gap-1 ${isReadOnly ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}>
                  <input type="radio" disabled={isReadOnly} name={`${label.toLowerCase()}Type`} checked={inputType === option.value} onChange={() => setInputType(option.value)} className="sr-only" />
                  <div className={`mr-3 w-5 h-5 rounded-full border-2 flex items-center justify-center ${inputType === option.value ? 'border-primary' : 'border-input'}`}>
                    {inputType === option.value && <div className="w-2 h-2 rounded-full bg-primary" />}
                  </div>
                  <p className="text-sm">{option.label}</p>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {enableCrop && imageToCrop && (
        <ImageCropDialog
          open={cropDialogOpen}
          onClose={handleCropClose}
          imageSrc={imageToCrop}
          onCropComplete={handleCropComplete}
          title={`Crop ${label}`}
          description="Adjust the crop area to remove whitespace and click Save"
          outputFileName={outputFileName}
        />
      )}
    </div>
  )
}
