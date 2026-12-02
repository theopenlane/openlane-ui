'use client'

import { useCallback } from 'react'
import { CampaignCampaignStatus } from '@repo/codegen/src/schema'
import { type TAssessmentRecipientOption } from '@/components/shared/assessment-recipient-select/assessment-recipient-select'
import { questionnaireCreateInput } from '@/components/pages/protected/campaigns/questionnaire-source'
import { toCampaignTargetInputs } from '@/components/pages/protected/campaigns/create/steps/targets/target-entry'
import { useCreateCampaignWithOptionalTargets } from '@/lib/graphql-hooks/campaign'
import { toAcknowledgementDueDate } from './use-send-acknowledgement-request'

type TAcknowledgementCampaign = {
  assessmentId: string
  name: string
  recipients: TAssessmentRecipientOption[]
  dueDate: Date | null
  emailTemplateID: string
}

export const useCreateAcknowledgementCampaign = () => {
  const { mutateAsync: createCampaign } = useCreateCampaignWithOptionalTargets()

  return useCallback(
    ({ assessmentId, name, recipients, dueDate, emailTemplateID }: TAcknowledgementCampaign) =>
      createCampaign({
        campaign: {
          name,
          status: CampaignCampaignStatus.DRAFT,
          ...questionnaireCreateInput({ source: 'assessment', id: assessmentId }),
          emailTemplateID: emailTemplateID || undefined,
          dueDate: toAcknowledgementDueDate(dueDate) ?? undefined,
        },
        targets: toCampaignTargetInputs(recipients.map(({ email, name: fullName, identityHolderID }) => ({ email, fullName, source: identityHolderID ? 'personnel' : 'manual' }))),
      }),
    [createCampaign],
  )
}
