import React from 'react'

interface QuestionnaireMessageCardProps {
  children: React.ReactNode
}

export const QuestionnaireMessageCard: React.FC<QuestionnaireMessageCardProps> = ({ children }) => (
  <div className="relative z-20 shadow-2xl bg-white dark:bg-card rounded-lg flex flex-col justify-center mx-auto my-auto py-16 px-12 w-full max-w-lg">
    <div className="flex flex-col items-center space-y-4">{children}</div>
  </div>
)
