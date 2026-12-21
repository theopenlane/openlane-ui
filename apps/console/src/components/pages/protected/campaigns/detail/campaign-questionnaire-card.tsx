'use client'

import React from 'react'
import NextLink from 'next/link'
import { Calendar, ExternalLink, FileText } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { formatTimeSince } from '@/utils/date'
import { PropertyCard } from '@/components/shared/property-row/property-card'
import { PropertyRow } from '@/components/shared/property-row/property-row'
import { questionnaireHref } from '../questionnaire-source'
import { type TCampaignQuestionnaire } from './campaign-questionnaire'

interface CampaignQuestionnaireCardProps {
  questionnaire: TCampaignQuestionnaire
  responsesHref: string | null
  launched: boolean
}

const NewTabButtonLink: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <Button variant="secondary" asChild className="w-full justify-center" icon={<ExternalLink />}>
    <NextLink href={href} target="_blank" rel="noopener noreferrer" prefetch={false}>
      {children}
    </NextLink>
  </Button>
)

export const CampaignQuestionnaireCard: React.FC<CampaignQuestionnaireCardProps> = ({ questionnaire, responsesHref, launched }) => {
  const responsesLink = responsesHref && (launched || questionnaire.ref.source === 'template') ? responsesHref : undefined

  return (
    <PropertyCard title={questionnaire.heading}>
      <p className="text-sm font-medium break-words">{questionnaire.name}</p>
      <PropertyRow icon={<Calendar size={16} />} label="Updated">
        {questionnaire.updatedAt && formatTimeSince(questionnaire.updatedAt)}
      </PropertyRow>
      <PropertyRow icon={<FileText size={16} />} label={questionnaire.detailLabel}>
        {questionnaire.detail}
      </PropertyRow>
      {responsesLink ? (
        <div>
          <NewTabButtonLink href={responsesLink}>View responses</NewTabButtonLink>
        </div>
      ) : (
        questionnaire.ref.source === 'assessment' && (
          <div>
            <NewTabButtonLink href={questionnaireHref(questionnaire.ref)}>Open questionnaire</NewTabButtonLink>
          </div>
        )
      )}
    </PropertyCard>
  )
}
