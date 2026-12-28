import React from 'react'
import { type Metadata } from 'next'
import { QuestionnaireBackground } from '@/components/pages/public/questionnaire/questionnaire-background'
import { QuestionnaireLayout } from '@/components/pages/public/questionnaire/questionnaire-layout'
import { QuestionnaireMessageCard } from '@/components/pages/public/questionnaire/questionnaire-message-card'

export const metadata: Metadata = {
  title: 'Questionnaire not found',
}

const QuestionnaireNotFound: React.FC = () => (
  <QuestionnaireBackground>
    <QuestionnaireLayout isLoading={false} removeBranding={false} customLogoUrl={null}>
      <QuestionnaireMessageCard>
        <h1 className="text-sm font-medium text-center">Questionnaire not found</h1>
        <p className="text-sm text-muted-foreground text-center">This link is incomplete or incorrect. Open the full link from your invitation email, or ask the sender for a new one.</p>
      </QuestionnaireMessageCard>
    </QuestionnaireLayout>
  </QuestionnaireBackground>
)

export default QuestionnaireNotFound
