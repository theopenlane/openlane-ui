'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@theopenlane/ui/dialog'
import { Upload } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import { Button, type ButtonProps } from '@theopenlane/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@theopenlane/ui/tabs'
import FileUpload from '@/components/shared/file-upload/file-upload'
import { acceptedFileTypes, acceptedFileTypesShort, maxFileSizeInMb } from '@/components/shared/file-upload/file-upload-config'
import { type TUploadedFile } from '@/components/shared/file-upload/types'
import { type TExistingFileSelection, type TExistingFilesPickerProps } from '@/components/shared/file-upload/existing-files-table'
import UploadedFileDetailsCard from '@/components/shared/file-upload/uploaded-file-details-card'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { useDiscardGuard } from '@/hooks/useDiscardGuard'
import { StagedUploadList } from './staged-upload-list'
import { type StagedUpload } from './staged-upload'

type DocumentsUploadDialogProps = {
  onUpload: (uploads: StagedUpload[], existingFileIds: string[]) => Promise<void>
  renderExistingFiles?: (picker: TExistingFilesPickerProps) => React.ReactNode
  isUploading: boolean
  title?: string
  buttonLabel?: string
  buttonVariant?: ButtonProps['variant']
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

const UPLOAD_COPY = { title: 'Document Upload', button: 'File Upload', submit: 'Upload', submitting: 'Uploading...' }
const ADD_COPY = { title: 'Add Documents', button: 'Add Files', submit: 'Add', submitting: 'Adding...' }

const DocumentsUploadDialog: React.FC<DocumentsUploadDialogProps> = ({ onUpload, renderExistingFiles, isUploading, title, buttonLabel, buttonVariant = 'secondary', open, onOpenChange }) => {
  const [internalOpen, setInternalOpen] = useState<boolean>(false)
  const isOpen = open ?? internalOpen
  const setIsOpen = onOpenChange ?? setInternalOpen
  const [stagedUploads, setStagedUploads] = useState<StagedUpload[]>([])
  const [existingFiles, setExistingFiles] = useState<TExistingFileSelection[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isSubmittingRef = useRef(false)
  const nextStagedIdRef = useRef(0)
  const isBusy = isUploading || isSubmitting
  const hasSelection = stagedUploads.length > 0 || existingFiles.length > 0
  const existingFileIds = existingFiles.map((file) => file.id)
  const copy = renderExistingFiles ? ADD_COPY : UPLOAD_COPY

  const closeAndReset = () => {
    setIsOpen(false)
    setStagedUploads([])
    setExistingFiles([])
  }

  const { requestClose, close, setHasUnsavedChanges, discardDialog } = useDiscardGuard(closeAndReset)

  useEffect(() => setHasUnsavedChanges(hasSelection), [hasSelection, setHasUnsavedChanges])

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setIsOpen(true)
    } else if (!isBusy) {
      requestClose()
    }
  }

  const handleFileUpload = async () => {
    if (!hasSelection || isSubmittingRef.current) {
      return
    }

    isSubmittingRef.current = true
    setIsSubmitting(true)

    try {
      await onUpload(stagedUploads, existingFileIds)
      close()
    } catch {
      return
    } finally {
      isSubmittingRef.current = false
      setIsSubmitting(false)
    }
  }

  const handleUploadedFile = ({ file }: TUploadedFile) => {
    if (!file) {
      return
    }

    nextStagedIdRef.current += 1
    const id = `staged-${nextStagedIdRef.current}`

    setStagedUploads((prev) => [{ id, file, name: '', category: '' }, ...prev])
  }

  const updateStagedUpload = (id: string, changes: Partial<StagedUpload>) => {
    setStagedUploads((prev) => prev.map((staged) => (staged.id === id ? { ...staged, ...changes } : staged)))
  }

  const removeStagedUpload = (id: string) => {
    setStagedUploads((prev) => prev.filter((staged) => staged.id !== id))
  }

  const selectExistingFile = (file: TExistingFileSelection) => {
    setExistingFiles((prev) => [file, ...prev])
  }

  const deselectExistingFile = (fileId: string) => {
    setExistingFiles((prev) => prev.filter((file) => file.id !== fileId))
  }

  const uploader = (
    <FileUpload acceptedFileTypes={acceptedFileTypes} onFileUpload={handleUploadedFile} acceptedFileTypesShort={acceptedFileTypesShort} maxFileSizeInMb={maxFileSizeInMb} multipleFiles={true} />
  )

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {!onOpenChange && (
        <DialogTrigger asChild>
          <Button variant={buttonVariant} icon={<Upload />} iconPosition="left" onClick={() => setIsOpen(true)} disabled={isUploading} loading={isUploading}>
            {buttonLabel ?? copy.button}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title ?? copy.title}</DialogTitle>
        </DialogHeader>
        {renderExistingFiles ? (
          <Tabs defaultValue="upload" className="min-w-0">
            <TabsList>
              <TabsTrigger value="upload" className="bg-unset">
                Upload
              </TabsTrigger>
              <TabsTrigger value="existingFiles" className="bg-unset">
                Existing Files
              </TabsTrigger>
            </TabsList>
            <TabsContent value="upload">{uploader}</TabsContent>
            <TabsContent value="existingFiles">{renderExistingFiles({ selectedFileIds: existingFileIds, onSelect: selectExistingFile, onDeselect: deselectExistingFile })}</TabsContent>
          </Tabs>
        ) : (
          uploader
        )}
        <StagedUploadList uploads={stagedUploads} onChange={updateStagedUpload} onRemove={removeStagedUpload} />
        {existingFiles.length > 0 && (
          <div className="flex flex-wrap gap-6">
            {existingFiles.map((file, index) => (
              <UploadedFileDetailsCard key={file.id} fileName={file.name} fileSize={file.size} index={index} handleDeleteFile={() => deselectExistingFile(file.id)} />
            ))}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Button variant="primary" onClick={handleFileUpload} loading={isBusy} disabled={isBusy || !hasSelection}>
            {isBusy ? copy.submitting : copy.submit}
          </Button>
          <CancelButton disabled={isBusy} onClick={close} />
        </div>
      </DialogContent>
      {discardDialog}
    </Dialog>
  )
}

export { DocumentsUploadDialog, type DocumentsUploadDialogProps }
