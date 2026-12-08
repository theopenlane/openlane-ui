'use client'

import React, { useMemo, useRef } from 'react'
import useFormSchema from '@/components/pages/protected/reviews/hooks/use-form-schema'
import { type ReviewDetailNode, useCreateReview } from '@/lib/graphql-hooks/review'
import { GenericDetailsSheet } from '@/components/shared/crud-base/generic-sheet'
import { getFieldsToRender } from '@/components/pages/protected/reviews/table/table-config'
import { type ReviewSheetConfig, type ReviewFieldProps, objectType } from '@/components/pages/protected/reviews/table/types'
import { type CreateReviewInput } from '@repo/codegen/src/schema'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import { buildReviewCreatePayload } from '@/components/pages/protected/reviews/create/utils'
import { useReviewEnumOptions } from '@/components/pages/protected/reviews/hooks/use-review-enum-options'
import { useReviewCreateDefaults } from '@/components/pages/protected/reviews/hooks/use-review-create-defaults'

interface CreateReviewSheetProps {
  entityId?: string
  riskId?: string
  controlId?: string
  programId?: string
  onClose: () => void
}

const CreateReviewSheet: React.FC<CreateReviewSheetProps> = ({ entityId, riskId, controlId, programId, onClose }) => {
  const { form } = useFormSchema()
  const plateEditorHelper = usePlateEditor()
  const stagedFilesRef = useRef<File[]>([])
  const existingFileIdsRef = useRef<string[]>([])

  const baseCreateMutation = useCreateReview()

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

  const { enumOpts, enumCreateHandlers } = useReviewEnumOptions()
  const seeds = useMemo(() => ({ controlIDs: controlId, entityIDs: entityId, riskIDs: riskId, programIDs: programId }), [controlId, entityId, riskId, programId])
  const createDefaultValues = useReviewCreateDefaults(seeds)

  const getName = (d: ReviewDetailNode) => d?.title

  const handleClose = () => {
    form.reset()

    onClose()
  }

  const sheetConfig: ReviewSheetConfig = {
    objectType,
    form,
    entityId,
    isCreateMode: true,
    data: undefined,
    isFetching: false,
    createMutation,
    createDefaultValues,
    buildPayload: (formData) => buildReviewCreatePayload(formData, plateEditorHelper),
    getName,
    renderFields: (props: ReviewFieldProps) =>
      getFieldsToRender(props, {
        enumOptions: enumOpts,
        enumCreateHandlers,
        onStagedFilesChange: (files: File[]) => {
          stagedFilesRef.current = files
        },
        onExistingFileIdsChange: (fileIds: string[]) => {
          existingFileIdsRef.current = fileIds
        },
      }),
  }

  return <GenericDetailsSheet onClose={handleClose} {...sheetConfig} />
}

export default CreateReviewSheet
