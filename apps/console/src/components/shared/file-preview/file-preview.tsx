'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Download } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import type { File as GqlFile } from '@repo/codegen/src/schema'
import { isSafeLinkHref } from '@/lib/html/sanitize-html'
import { SanitizedHtml } from '@/components/shared/sanitized-html/sanitized-html'
import CsvPreview from '@/components/shared/file-preview/csv-preview'
import { isFetchedPreviewKind, resolveFileKind, type TFetchedPreviewKind, type TPreviewFileShape } from '@/components/shared/file-preview/preview-mime'
import { InfoCard } from '@/components/shared/file-preview/preview-chrome'
import { LoadingSpinner } from '@/components/shared/loading/loading-spinner'
import { useDownloadStoredFiles, useStoredFileBlob } from '@/lib/graphql-hooks/stored-file'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'

// pdf.js needs the browser, so the pdf preview only loads on the client
const PdfPreview = dynamic(() => import('@/components/shared/file-preview/pdf-preview'), { ssr: false, loading: () => <LoadingSpinner label="Loading file preview" /> })

export { isSafeLinkHref, SAFE_LINK_PROTOCOLS } from '@/lib/html/sanitize-html'

type PreviewFile = Pick<GqlFile, 'id' | 'downloadURL' | 'providedFileName' | 'providedFileExtension' | 'detectedMimeType'>

type FetchedFormat = TFetchedPreviewKind
type Format = FetchedFormat | 'unsupported'

const PREVIEW_SCROLL_CLASS = 'docx-preview-container overflow-auto rounded-md border bg-card p-4 [&_.docx-wrapper]:bg-transparent!'
const PROSE_CARD_CLASS = 'prose prose-sm dark:prose-invert max-w-none rounded-md border bg-card p-6'

const DOCX_OPTIONS = {
  renderAltChunks: false,
  renderChanges: false,
  renderComments: false,
  experimental: false,
  useBase64URL: true,
}

export const detectFormat = (file: TPreviewFileShape): Format => {
  const kind = resolveFileKind(file)

  return kind && isFetchedPreviewKind(kind) ? kind : 'unsupported'
}

type Props = {
  file: PreviewFile
  className?: string
}

const FilePreview: React.FC<Props> = ({ file, className }) => {
  const { detectedMimeType, providedFileExtension, providedFileName } = file
  const format = useMemo(() => detectFormat({ detectedMimeType, providedFileExtension, providedFileName }), [detectedMimeType, providedFileExtension, providedFileName])

  if (format === 'unsupported') {
    return <UnsupportedPreview file={file} />
  }

  return <FetchingPreview file={file} format={format} className={className} />
}

const FetchingPreview: React.FC<Props & { format: FetchedFormat }> = ({ file, format, className }) => {
  const { data: blob, error } = useStoredFileBlob(file)

  if (error) return <InfoCard tone="error" message={parseErrorMessage(error)} action={<DownloadButton file={file} />} />
  if (!blob) return <LoadingSpinner label="Loading file preview" />

  switch (format) {
    case 'pdf':
      return <PdfPreview source={blob} title={file.providedFileName} className={className} errorAction={<DownloadButton file={file} />} />
    case 'docx':
      return <DocxPreview blob={blob} file={file} />
    default:
      return <TextualPreview blob={blob} format={format} />
  }
}

const TextualPreview: React.FC<{ blob: Blob; format: Exclude<FetchedFormat, 'pdf' | 'docx'> }> = ({ blob, format }) => {
  const [text, setText] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    blob
      .text()
      .then((content) => {
        if (!cancelled) setText(content)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [blob])

  if (failed) return <InfoCard tone="error" message="Could not read this file." />
  if (text === null) return <LoadingSpinner label="Loading file preview" />

  switch (format) {
    case 'markdown':
      return (
        <div className={PROSE_CARD_CLASS}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
        </div>
      )
    case 'html':
      return <HtmlPreview text={text} />
    case 'csv':
      return <CsvPreview text={text} />
    case 'text':
      return (
        <div className={PROSE_CARD_CLASS}>
          <pre className="whitespace-pre-wrap wrap-break-word font-mono text-sm">{text}</pre>
        </div>
      )
  }
}

const DocxPreview: React.FC<{ blob: Blob; file: PreviewFile }> = ({ blob, file }) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [docxError, setDocxError] = useState<string | null>(null)

  useEffect(() => {
    if (!containerRef.current) return
    let cancelled = false
    const target = containerRef.current

    import('docx-preview')
      .then(async ({ renderAsync }) => {
        if (cancelled) return

        target.innerHTML = ''
        await renderAsync(blob, target, undefined, DOCX_OPTIONS)
        if (cancelled) return
        sanitizeAnchors(target)
      })
      .catch((err: unknown) => {
        if (!cancelled) setDocxError(err instanceof Error ? err.message : 'Failed to render document')
      })

    return () => {
      cancelled = true
      target.innerHTML = ''
    }
  }, [blob])

  if (docxError) {
    return <InfoCard tone="error" message={`Could not render this Word document: ${docxError}`} action={<DownloadButton file={file} />} />
  }

  return <div ref={containerRef} className={PREVIEW_SCROLL_CLASS} />
}

const sanitizeAnchors = (root: HTMLElement) => {
  for (const a of root.querySelectorAll('a')) {
    const href = a.getAttribute('href')
    if (!href) continue
    if (!isSafeLinkHref(href, window.location.origin)) {
      a.removeAttribute('href')
      continue
    }
    a.target = '_blank'
    a.rel = 'noreferrer noopener'
  }
}

const HtmlPreview: React.FC<{ text: string }> = ({ text }) => <SanitizedHtml value={text} className={PROSE_CARD_CLASS} />

const UnsupportedPreview: React.FC<{ file: PreviewFile }> = ({ file }) => {
  const ext = file.providedFileExtension.replace(/^\./, '').toLowerCase()
  const isLegacyDoc = ext === 'doc'
  return (
    <InfoCard
      tone="muted"
      message={
        <>
          <p className="font-medium">{isLegacyDoc ? 'Word 97-2003 (.doc) cannot be previewed in-browser.' : 'Preview not supported for this file type.'}</p>
          <p className="text-muted-foreground">
            {file.providedFileName}
            {ext ? ` (.${ext})` : ''}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            {isLegacyDoc ? 'Re-save the document as .docx to enable in-browser preview, or download to view.' : 'Supported formats: PDF, Word (.docx), CSV, Markdown, HTML, Plain Text.'}
          </p>
        </>
      }
      action={<DownloadButton file={file} />}
    />
  )
}

export const DownloadButton: React.FC<{ file: PreviewFile; variant?: 'secondary' | 'outline' }> = ({ file, variant = 'secondary' }) => {
  const { mutate: downloadFiles, isPending: isDownloading } = useDownloadStoredFiles()

  if (!file.downloadURL) return null

  return (
    <Button variant={variant} icon={<Download className="h-4 w-4" />} iconPosition="left" loading={isDownloading} disabled={isDownloading} onClick={() => downloadFiles([file])}>
      Download
    </Button>
  )
}

export default FilePreview
