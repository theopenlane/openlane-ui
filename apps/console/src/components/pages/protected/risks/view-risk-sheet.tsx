'use client'

import React, { useCallback } from 'react'
import useFormSchema, { type EditRisksFormData } from './view/hooks/use-form-schema'
import { type RiskFieldsFragment, type UpdateRiskInput, type CreateRiskInput, RiskRiskStatus } from '@repo/codegen/src/schema'
import { useGetRiskById, useRiskComments } from '@/lib/graphql-hooks/risk'
import CommentsSection from '@/components/shared/comments/comments-section'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import usePlateEditor from '@/components/shared/plate/usePlateEditor'
import TitleField from './view/fields/title-field'
import DetailsField from './view/fields/details-field'
import PropertiesCard from './view/cards/properties-card'
import { type Value } from 'platejs'
import { GenericDetailsSheet, type GenericDetailsSheetConfig, type RenderFieldsProps, type RenderHeaderProps } from '@/components/shared/crud-base/generic-sheet'
import { SlideoutPreviewHeader } from '@/components/shared/crud-base/slideout-preview-header'
import PastDueBadge from '@/components/shared/past-due-badge/past-due-badge'
import { RiskSheetSkeleton } from '@/components/shared/sheet-skeleton/detail-sheet-skeletons'

type Props = {
  entityId: string | null
  onClose: () => void
}

const ViewRiskSheet: React.FC<Props> = ({ entityId, onClose }) => {
  const { form } = useFormSchema()
  const { data, isLoading } = useGetRiskById(entityId)
  const plateEditorHelper = usePlateEditor()
  const comments = useRiskComments(entityId)

  const getName = useCallback((d: RiskFieldsFragment) => d?.name, [])

  const normalizeData = useCallback(
    (d: RiskFieldsFragment): Partial<EditRisksFormData> => ({
      name: d.name ?? '',
      riskKindName: d.riskKindName ?? undefined,
      riskCategoryName: d.riskCategoryName ?? undefined,
      score: d.score ?? 0,
      impact: d.impact ?? undefined,
      likelihood: d.likelihood ?? undefined,
      status: d.status ?? RiskRiskStatus.IDENTIFIED,
      details: d.details ?? '',
      detailsJSON: (d.detailsJSON as Value) ?? undefined,
      mitigation: d.mitigation ?? '',
      businessCosts: d.businessCosts ?? '',
      tags: d.tags || [],
      residualScore: d.residualScore ?? 0,
      reviewFrequency: d.reviewFrequency ?? undefined,
      nextReviewDueAt: d.nextReviewDueAt ?? '',
      riskDecision: d.riskDecision ?? undefined,
      mitigatedAt: d.mitigatedAt ?? '',
    }),
    [],
  )

  const buildPayload = useCallback(
    async (values: EditRisksFormData): Promise<UpdateRiskInput | CreateRiskInput> => {
      const details = values.detailsJSON ? await plateEditorHelper.convertToHtml(values.detailsJSON as Value) : (values.details as string | undefined)
      const businessCosts = values.businessCosts ? await plateEditorHelper.convertToHtml(values.businessCosts as Value) : undefined
      const mitigation = values.mitigation ? await plateEditorHelper.convertToHtml(values.mitigation as Value) : undefined

      return {
        name: values.name,
        riskKindName: values.riskKindName,
        riskCategoryName: values.riskCategoryName,
        score: values.score,
        impact: values.impact,
        likelihood: values.likelihood,
        status: values.status,
        details,
        detailsJSON: values.detailsJSON,
        businessCosts,
        mitigation,
        tags: values.tags ?? [],
      }
    },
    [plateEditorHelper],
  )

  const renderHeader = useCallback(({ close }: RenderHeaderProps) => <SlideoutPreviewHeader title="Risk" close={close} fullPagePath={entityId ? `/exposure/risks/${entityId}` : null} />, [entityId])
  const renderFields = useCallback(
    ({ isEditing, isCreate, data: risk, handleUpdateField, isEditAllowed }: RenderFieldsProps<RiskFieldsFragment, UpdateRiskInput>) => {
      const isStatusForPastDue = risk?.status === RiskRiskStatus.OPEN || risk?.status === RiskRiskStatus.IDENTIFIED || risk?.status === RiskRiskStatus.IN_PROGRESS
      return (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <TitleField isEditing={isEditing} isEditAllowed={isEditAllowed} form={form} initialValue={risk?.name} handleUpdate={(val) => handleUpdateField(val)} />
            {!isEditing && !isCreate && isStatusForPastDue && <PastDueBadge severity={risk?.impact} createdAt={risk?.createdAt} />}
          </div>
          <PropertiesCard form={form} risk={risk} isEditing={isEditing} isEditAllowed={isEditAllowed} handleUpdate={(val) => handleUpdateField(val)} isCreate={isCreate} />
          <DetailsField isEditing={isEditing} initialValue={risk?.detailsJSON || risk?.details || ''} isEditAllowed={isEditAllowed} isCreate={isCreate} />
        </div>
      )
    },
    [form],
  )

  const sheetConfig: GenericDetailsSheetConfig<EditRisksFormData, RiskFieldsFragment, UpdateRiskInput, unknown, CreateRiskInput, unknown> = {
    objectType: ObjectTypes.RISK,
    form,
    entityId,
    isCreateMode: false,
    basePath: '/exposure/risks',
    data: entityId ? data?.risk : undefined,
    isFetching: isLoading,
    skeleton: <RiskSheetSkeleton />,
    onClose,
    buildPayload,
    normalizeData,
    getName,
    renderFields,
    renderHeader,
  }

  return (
    <GenericDetailsSheet
      onClose={onClose}
      {...sheetConfig}
      extraContent={
        entityId ? (
          <div className="mt-6 pb-4">
            <CommentsSection key={entityId} {...comments} />
          </div>
        ) : undefined
      }
    />
  )
}

export default ViewRiskSheet
