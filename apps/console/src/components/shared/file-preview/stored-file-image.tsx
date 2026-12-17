'use client'

import React, { useEffect, useState } from 'react'
import { LoadingSpinner } from '@/components/shared/loading/loading-spinner'
import { useStoredFileBlob, type TDownloadableFile } from '@/lib/graphql-hooks/stored-file'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'

const useObjectUrl = (blob?: Blob) => {
  const [objectUrl, setObjectUrl] = useState<string>()

  useEffect(() => {
    if (!blob) return

    const nextUrl = URL.createObjectURL(blob)
    setObjectUrl(nextUrl)

    return () => {
      URL.revokeObjectURL(nextUrl)
      setObjectUrl(undefined)
    }
  }, [blob])

  return objectUrl
}

type StoredFileImageProps = {
  file: TDownloadableFile
  className?: string
}

export const StoredFileImage: React.FC<StoredFileImageProps> = ({ file, className }) => {
  const { data: blob, error } = useStoredFileBlob(file)
  const objectUrl = useObjectUrl(blob)

  if (error) {
    return (
      <span role="alert" className="flex min-h-36 w-full items-center justify-center p-4 text-center text-sm text-muted-foreground">
        {parseErrorMessage(error)}
      </span>
    )
  }

  if (!objectUrl) return <LoadingSpinner label={`Loading ${file.providedFileName}`} className="h-36" />

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={objectUrl} alt={file.providedFileName} className={className} />
}
