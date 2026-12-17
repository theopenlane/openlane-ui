'use client'

import React from 'react'
import { type TExistingFilesPickerProps } from '@/components/shared/file-upload/existing-files-table'
import { UnlinkedFilesTable } from '@/components/shared/file-upload/unlinked-files-table'
import { useReviewFileIds } from '@/lib/graphql-hooks/review'

type TReviewExistingFilesProps = TExistingFilesPickerProps & {
  reviewId: string
}

const ReviewExistingFiles: React.FC<TReviewExistingFilesProps> = ({ reviewId, ...picker }) => {
  const { data: linkedFileIds, isError } = useReviewFileIds(reviewId)

  return <UnlinkedFilesTable linkedFileIds={linkedFileIds} isError={isError} {...picker} />
}

export { ReviewExistingFiles }
