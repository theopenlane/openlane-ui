import React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import { Button } from '@theopenlane/ui/button'
import { Download } from 'lucide-react'
import { useDownloadStoredFiles } from '@/lib/graphql-hooks/stored-file'
import type { TFile } from '@/components/shared/file-table/columns'
import dynamic from 'next/dynamic'
import { isCsvFile, isImageFile, isPdfFile } from './preview-mime'
import { LoadingSpinner } from '@/components/shared/loading/loading-spinner'
import { StoredFileImage } from './stored-file-image'

const FilePreview = dynamic(() => import('./file-preview'), { ssr: false, loading: () => <LoadingSpinner label="Loading file preview" /> })

type TFilePreviewDialogProps = {
  file: TFile | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const FilePreviewDialog: React.FC<TFilePreviewDialogProps> = ({ file, open, onOpenChange }) => {
  const { mutate: downloadFiles, isPending: isDownloading } = useDownloadStoredFiles()

  if (!file) return null

  const showImage = isImageFile(file)
  const showPdf = isPdfFile(file)
  const showCsv = isCsvFile(file)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[90vw] w-275 h-[85vh] flex flex-col gap-3 p-4">
        <DialogHeader className="pr-10">
          <DialogTitle className="truncate" title={file.providedFileName}>
            {file.providedFileName}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden rounded border bg-background-secondary flex items-center justify-center">
          {showImage && <StoredFileImage file={file} className="max-w-full max-h-full object-contain" />}
          {showPdf && <FilePreview file={file} className="h-full rounded-none border-none" />}
          {showCsv && (
            <div className="flex-1 min-h-0 min-w-0 self-stretch p-3">
              <FilePreview file={file} />
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button variant="secondary" icon={<Download />} iconPosition="left" loading={isDownloading} disabled={!file.downloadURL || isDownloading} onClick={() => downloadFiles([file])}>
            Download
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default FilePreviewDialog
