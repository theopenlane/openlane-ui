'use client'

import React, { useMemo, useRef, useState } from 'react'
import { FilePlus, ShieldCheck } from 'lucide-react'
import useFormSchema, { bulkEditFieldSchema, type ReviewBulkEditAssociations } from '../hooks/use-form-schema'

import { type ReviewDetailNode, useReview, useCreateReview, useBulkDeleteReview, useBulkEditReview, useLoadReviewCompletionStates } from '@/lib/graphql-hooks/review'
import { useSearchParams, useRouter } from 'next/navigation'
import { GenericTablePage } from '@/components/shared/crud-base/page'
import { breadcrumbs, bulkEditFieldLabels, getFieldsToRender, getFilterFields, mapReviewFilterKey, visibilityFields } from './table-config'
import { type ReviewSheetConfig, type ReviewTablePageConfig, type ReviewFieldProps, objectType, objectName, tableKey, exportType, orderFieldEnum, defaultSorting } from './types'
import { getColumns } from './columns'
import TableComponent from './table'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { buildReviewCreatePayload } from '../create/utils'
import { type CreateReviewInput, ReviewReviewStatus, type UpdateReviewInput } from '@repo/codegen/src/schema'
import { getAssociationInput } from '@/components/shared/object-association/utils'
import { useResponsibilityFilterOptions } from '@/components/shared/table-filter/use-responsibility-filter-options'
import { useReviewEnumOptions } from '../hooks/use-review-enum-options'
import { REVIEW_BULK_RESPONSIBILITY_FIELDS } from '../review-responsibility'
import { useReviewCreateDefaults } from '../hooks/use-review-create-defaults'
import { accessReviewDirectoryName } from '../common/access-review-target'
import { UserFacingError } from '@/utils/graphQlErrorMatcher'
import { StartAccessReviewDialog } from '../access-review/start-access-review-dialog'
import { useCanStartAccessReview } from '../access-review/use-can-start-access-review'
import ReviewSheetResolver from '../common/review-sheet-resolver'
import { AccessEnum } from '@/lib/authz/enums/access-enum'
import { REVIEW_KIND_NAMES } from '../common/review-kinds'
import { useProgramSelect } from '@/lib/graphql-hooks/program'

const ReviewPage: React.FC = () => {
  const { form } = useFormSchema()

  const router = useRouter()
  const searchParams = useSearchParams()
  const id = searchParams.get('id')
  const isCreate = searchParams.get('create') === 'true'
  const { data, isLoading } = useReview(id || undefined)
  const plateEditorHelper = usePlateEditor()
  const [isAccessReviewOpen, setIsAccessReviewOpen] = useState(false)
  const canStartAccessReview = useCanStartAccessReview()

  const stagedFilesRef = useRef<File[]>([])
  const existingFileIdsRef = useRef<string[]>([])

  const getName = (data: ReviewDetailNode) => data?.title

  const baseCreateMutation = useCreateReview()
  const baseBulkDeleteMutation = useBulkDeleteReview()
  const bulkEditMutation = useBulkEditReview()
  const loadCompletionStates = useLoadReviewCompletionStates()

  const ensureAccessReviewsAreFinished = async (ids: string[]) => {
    const reviews = await loadCompletionStates(ids)
    if (reviews.some((review) => review.status !== ReviewReviewStatus.COMPLETED && accessReviewDirectoryName(review))) {
      throw new UserFacingError('User access reviews can only be completed or approved from their own page. Remove them from the selection and try again.')
    }
  }

  const createMutation = {
    isPending: baseCreateMutation.isPending,
    mutateAsync: async (input: CreateReviewInput) => {
      const reviewFiles = stagedFilesRef.current.length > 0 ? stagedFilesRef.current : undefined
      const fileIDs = existingFileIdsRef.current.length > 0 ? existingFileIdsRef.current : undefined
      const result = await baseCreateMutation.mutateAsync({ input: { ...input, fileIDs }, reviewFiles })
      stagedFilesRef.current = []
      existingFileIdsRef.current = []
      return result
    },
  }

  const deleteMutation = {
    isPending: baseBulkDeleteMutation.isPending,
    mutateAsync: async (params: { ids: string[] }) => {
      const result = await baseBulkDeleteMutation.mutateAsync({ ids: params.ids })
      return result.deleteBulkReview
    },
  }

  const { enumOpts: reviewEnumOpts, enumCreateHandlers } = useReviewEnumOptions()
  const { programOptions, hasProgramAccess } = useProgramSelect()
  const responsibilityOptions = useResponsibilityFilterOptions()

  const enumOpts = { ...reviewEnumOpts, programIDsOptions: programOptions }
  const filterFields = useMemo(() => getFilterFields(reviewEnumOpts, responsibilityOptions), [reviewEnumOpts, responsibilityOptions])
  const createDefaultValues = useReviewCreateDefaults()

  const handleCloseViewSheet = () => {
    const newSearchParams = new URLSearchParams(searchParams.toString())
    newSearchParams.delete('id')
    router.replace(`${window.location.pathname}?${newSearchParams.toString()}`)
  }

  const sheetConfig: ReviewSheetConfig = {
    objectType: objectType,
    form,
    entityId: null,
    data: isCreate ? data?.review : undefined,
    isFetching: isLoading,
    createMutation,
    deleteMutation,
    createDefaultValues,
    buildPayload: (formData) => buildReviewCreatePayload(formData, plateEditorHelper),
    getName,
    renderFields: (props: ReviewFieldProps) =>
      getFieldsToRender(props, {
        enumOptions: reviewEnumOpts,
        enumCreateHandlers,
        onStagedFilesChange: (files: File[]) => {
          stagedFilesRef.current = files
        },
        onExistingFileIdsChange: (fileIds: string[]) => {
          existingFileIdsRef.current = fileIds
        },
      }),
  }

  const tableConfig: ReviewTablePageConfig = {
    objectType,
    objectName,
    tableKey,
    exportType,
    orderFieldEnum,
    defaultSorting,
    defaultVisibility: visibilityFields,
    filterFields,
    mapFilterKey: mapReviewFilterKey,
    searchFields: ['titleContainsFold', 'summaryContainsFold', 'detailsContainsFold'],
    breadcrumbs,
    form,
    getColumns,
    TableComponent,
    sheetConfig,
    onBulkDelete: async (ids: string[]) => {
      const result = await baseBulkDeleteMutation.mutateAsync({ ids })
      return result.deleteBulkReview
    },
    onBulkEdit: async (ids: string[], input: UpdateReviewInput & ReviewBulkEditAssociations) => {
      const { programIDs, ...rest } = input
      if (rest.status === ReviewReviewStatus.COMPLETED || rest.approved) await ensureAccessReviewsAreFinished(ids)
      const result = await bulkEditMutation.mutateAsync({ ids, input: { ...rest, ...getAssociationInput({}, { programIDs }) } })
      return result.updateBulkReview
    },
    bulkEditFormSchema: hasProgramAccess ? bulkEditFieldSchema : bulkEditFieldSchema.omit({ programIDs: true }),
    bulkEditFieldLabels,
    enumOpts,
    responsibilityFields: REVIEW_BULK_RESPONSIBILITY_FIELDS,
    createPermission: AccessEnum.CanCreateReview,
    createOptions: canStartAccessReview
      ? [
          { key: 'review', label: 'Review', icon: <FilePlus size={16} /> },
          { key: 'user-access-review', label: REVIEW_KIND_NAMES.userAccess, icon: <ShieldCheck size={16} />, onSelect: () => setIsAccessReviewOpen(true) },
        ]
      : undefined,
  }

  return (
    <>
      <GenericTablePage {...tableConfig} />
      <ReviewSheetResolver reviewId={isCreate ? null : id} onClose={handleCloseViewSheet} />
      {isAccessReviewOpen && <StartAccessReviewDialog onClose={() => setIsAccessReviewOpen(false)} />}
    </>
  )
}

export default ReviewPage
