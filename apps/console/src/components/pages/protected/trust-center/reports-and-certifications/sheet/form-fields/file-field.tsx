'use client'
import { useFormContext } from 'react-hook-form'
import { Label } from '@theopenlane/ui/label'
import FileUpload from '@/components/shared/file-upload/file-upload'
import { trustCenterDocAcceptedFileTypes, trustCenterDocAcceptedFileTypesShort } from '@/components/shared/file-upload/file-upload-config'
import { type TUploadedFile } from '@/components/pages/protected/evidence/upload/types/TUploadedFile'
import { FileText, Repeat2 } from 'lucide-react'
import { Card } from '@theopenlane/ui/cardpanel'
import { Button } from '@theopenlane/ui/button'
import { FormMessage } from '@theopenlane/ui/form'

interface Props {
  isEditing: boolean
  onFileUpload: (file: TUploadedFile | null) => void
  uploadedFile?: File | null
}

export const FileField = ({ onFileUpload, uploadedFile }: Props) => {
  const {
    formState: { errors },
  } = useFormContext()

  const handleRemoveFile = () => {
    onFileUpload(null)
  }

  return (
    <div>
      <Label>Document file</Label>
      {uploadedFile ? (
        <>
          <Card className="w-full p-2 shadow-[0px_1px_2px_0px_#09151D0A]">
            <div className="flex gap-2 p-2 items-center justify-between">
              <div className="flex gap-5 p-2 flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="p-2 rounded-md bg-border border border-muted flex items-center justify-center">
                    <FileText size={16} />
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-sm leading-5 truncate max-w-[240px]" title={uploadedFile.name}>
                    {uploadedFile.name}
                  </div>
                  <div className="text-xs font-normal leading-4 text-muted-foreground">Size: {Math.round((uploadedFile.size ?? 0) / 1024)} KB</div>
                </div>
              </div>
              <Button type="button" icon={<Repeat2 />} iconPosition="left" onClick={handleRemoveFile} variant="secondary">
                Replace
              </Button>
            </div>
          </Card>
        </>
      ) : (
        <FileUpload
          onFileUpload={onFileUpload}
          maxFileSizeInMb={10}
          acceptedFileTypes={trustCenterDocAcceptedFileTypes}
          acceptedFileTypesShort={trustCenterDocAcceptedFileTypesShort}
          multipleFiles={false}
        />
      )}

      <FormMessage error={errors.file} />
    </div>
  )
}
