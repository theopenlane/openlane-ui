'use client'

import React, { useState } from 'react'
import { Download, Eye, FileSpreadsheet } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { Card } from '@theopenlane/ui/cardpanel'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@theopenlane/ui/dialog'
import CsvPreview from '@/components/shared/file-preview/csv-preview'
import { downloadFile } from '@/utils/downloadFile'
import { UTF8_BOM } from '@/utils/exportToCSV'
import { formatFileSize } from '@/utils/strings'

type TDocumentRowProps = {
  name: string
  size?: number | null
  onPreview?: () => void
  onDownload: () => void
  isDownloading?: boolean
}

export const DocumentRow: React.FC<TDocumentRowProps> = ({ name, size, onPreview, onDownload, isDownloading }) => (
  <Card className="flex items-center gap-3 p-3">
    <FileSpreadsheet size={20} className="shrink-0 text-muted-foreground" aria-hidden />
    <div className="min-w-0 flex-1">
      <p className="truncate" title={name}>
        {name}
      </p>
      {!!size && <p className="text-xs text-muted-foreground">{formatFileSize(size)}</p>}
    </div>
    {onPreview && <Button type="button" variant="transparent" size="icon-sm" icon={<Eye size={16} />} descriptiveTooltipText={`Preview ${name}`} onClick={onPreview} />}
    <Button type="button" variant="transparent" size="icon-sm" icon={<Download size={16} />} descriptiveTooltipText={`Download ${name}`} disabled={isDownloading} onClick={onDownload} />
  </Card>
)

export const DraftCsvDocument: React.FC<{ name: string; getText: () => string }> = ({ name, getText }) => {
  const [text, setText] = useState<string | null>(null)

  return (
    <>
      <DocumentRow name={name} onPreview={() => setText(getText())} onDownload={() => downloadFile([UTF8_BOM, getText()], name, 'text/csv;charset=utf-8')} />
      <Dialog open={text !== null} onOpenChange={(open) => !open && setText(null)}>
        <DialogContent className="flex h-[85vh] w-275 max-w-[90vw] flex-col gap-3 p-4">
          <DialogHeader className="pr-10">
            <DialogTitle className="truncate">{name}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 min-w-0 flex-1 p-3">{text !== null && <CsvPreview text={text} />}</div>
        </DialogContent>
      </Dialog>
    </>
  )
}
