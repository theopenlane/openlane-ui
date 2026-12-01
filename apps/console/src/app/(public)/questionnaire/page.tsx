import React, { Suspense } from 'react'
import { type Metadata } from 'next'
import { QuestionnairePage } from '@/components/pages/public/questionnaire/questionnaire'
import { QuestionnaireBackground } from '@/components/pages/public/questionnaire/questionnaire-background'

export const metadata: Metadata = {
  title: 'Questionnaire',
}

interface QuestionnaireProps {
  searchParams: Promise<{
    token?: string
  }>
}

const Questionnaire: React.FC<QuestionnaireProps> = async ({ searchParams }) => {
  const { token } = await searchParams

  return (
    <Suspense>
      <QuestionnaireBackground>
        <QuestionnairePage token={token} />
      </QuestionnaireBackground>
    </Suspense>
  )
}

export default Questionnaire
