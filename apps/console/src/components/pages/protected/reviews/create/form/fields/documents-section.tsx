'use client'

import React from 'react'
import { useFilterUnlinkedReviewFiles, useGetReviewFilesPaginated, useUpdateReview, useUploadReviewFiles } from '@/lib/graphql-hooks/review'
import { DocumentsSection } from '@/components/shared/documents-section/documents-section'
import { toFileUploadArgs, type StagedUpload } from '@/components/shared/documents-section/staged-upload'
import { ReviewExistingFiles } from './review-existing-files'
import { DocumentsCreateSection } from '@/components/shared/documents-section/documents-create-section'
import { FileOrderField, OrderDirection } from '@repo/codegen/src/schema'
import { useOrgTablePagination, useOrgTableSort } from '@/hooks/use-org-table-state'
import { type TableKeyValue } from '@theopenlane/ui/table-key'
import { DEFAULT_PAGINATION } from '@/constants/pagination'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'

type ReviewDocumentsSectionProps = {
  reviewId?: string
  isEditAllowed: boolean
  isCreate: boolean
  onStagedFilesChange?: (files: File[]) => void
  onExistingFileIdsChange?: (fileIds: string[]) => void
}

const REVIEW_FILES_TABLE_KEY = 'review-files' as TableKeyValue

const ReviewDocumentsSection: React.FC<ReviewDocumentsSectionProps> = ({ reviewId, isEditAllowed, isCreate, onStagedFilesChange, onExistingFileIdsChange }) => {
  const [pagination, setPagination] = useOrgTablePagination(DEFAULT_PAGINATION, REVIEW_FILES_TABLE_KEY)
  const [orderBy, setOrderBy] = useOrgTableSort(REVIEW_FILES_TABLE_KEY, FileOrderField, [
    {
      field: FileOrderField.created_at,
      direction: OrderDirection.DESC,
    },
  ])
  const { successNotification, errorNotification } = useNotification()

  const { files, isLoading, isError, pageInfo, totalCount } = useGetReviewFilesPaginated({
    reviewId,
    orderBy,
    pagination,
  })

  const { mutateAsync: uploadFiles, isPending: isUploading } = useUploadReviewFiles()
  const { mutateAsync: updateReview } = useUpdateReview()
  const filterUnlinkedFiles = useFilterUnlinkedReviewFiles(reviewId ?? '')

  if (isCreate || !reviewId) {
    if (isCreate && onStagedFilesChange) {
      return <DocumentsCreateSection onFilesChange={onStagedFilesChange} onFileIdsChange={onExistingFileIdsChange} />
    }
    return null
  }

  const handleUpload = async (uploads: StagedUpload[], existingFileIds: string[]) => {
    try {
      const { files: reviewFiles, metadata: reviewFilesMetadata } = toFileUploadArgs(uploads)
      const addFileIDs = await filterUnlinkedFiles(existingFileIds)

      if (reviewFiles.length > 0 || addFileIDs.length > 0) {
        await uploadFiles({
          updateReviewId: reviewId,
          input: { addFileIDs },
          reviewFiles,
          reviewFilesMetadata,
        })
      }
      successNotification({
        title: 'Documents added',
        description: 'Documents have been successfully added to this review.',
      })
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
      throw error
    }
  }

  const handleRemoveFile = async (fileId: string) => {
    try {
      await updateReview({
        updateReviewId: reviewId,
        input: {
          removeFileIDs: [fileId],
        },
      })
      successNotification({
        title: 'Document removed',
        description: 'The document has been successfully removed.',
      })
    } catch (error) {
      const errorMessage = parseErrorMessage(error)
      errorNotification({
        title: 'Error',
        description: errorMessage,
      })
    }
  }

  return (
    <DocumentsSection
      parentId={reviewId}
      editAllowed={isEditAllowed}
      tableKey={REVIEW_FILES_TABLE_KEY}
      files={files}
      isLoading={isLoading}
      isError={isError}
      pageInfo={pageInfo}
      totalCount={totalCount}
      pagination={pagination}
      onPaginationChange={setPagination}
      defaultSorting={orderBy}
      onSortChange={setOrderBy}
      upload={{ onUpload: handleUpload, isUploading, renderExistingFiles: (picker) => <ReviewExistingFiles reviewId={reviewId} {...picker} /> }}
      onRemoveFile={handleRemoveFile}
    />
  )
}

export { ReviewDocumentsSection }
