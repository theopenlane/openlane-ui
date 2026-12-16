'use client'

import React, { useCallback, useEffect, useState, useMemo, useRef } from 'react'
import { useNotification } from '@/hooks/useNotification'
import { Survey } from 'survey-react-ui'
import { type ITheme, type Model } from 'survey-core'
import { createSurveyModel } from '@/components/shared/survey/survey-model'
import { useSession } from 'next-auth/react'
import '@/styles/questionnaire/survey-viewer.css'
import { decodeQuestionnaireToken } from '@/lib/questionnaire-token'
import { useQuestionnaire, useSubmitQuestionnaire, useResendQuestionnaireLink } from '@/lib/query-hooks/questionnaire'
import { attachSurveyProgressText } from '@/components/shared/survey/survey-progress-text'
import { CircleCheckBig, MailCheck } from 'lucide-react'
import { Button } from '@theopenlane/ui/button'
import { recaptchaSiteKey } from '@repo/dally/auth'
import { QuestionnaireLayout } from './questionnaire-layout'

interface QuestionnairePageProps {
  token?: string
}

const isTokenExpired = (token: string): boolean => {
  const decoded = decodeQuestionnaireToken(token)
  if (!decoded?.exp) return false
  return Date.now() >= decoded.exp * 1000
}

export const QuestionnairePage: React.FC<QuestionnairePageProps> = ({ token }) => {
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [linkResent, setLinkResent] = useState(false)
  const { errorNotification } = useNotification()
  const { data: sessionData } = useSession()
  const resendLink = useResendQuestionnaireLink()

  const tokenExpired = useMemo(() => {
    if (!token) return false
    return isTokenExpired(token)
  }, [token])

  const decodedToken = useMemo(() => (token ? decodeQuestionnaireToken(token) : null), [token])

  const hasTokenEmail = useMemo(() => Boolean(decodedToken?.email?.trim()), [decodedToken])

  const handleResendLink = useCallback(async () => {
    if (!decodedToken?.assessment_id || !decodedToken?.email) return

    let recaptchaToken = ''
    if (recaptchaSiteKey) {
      recaptchaToken = await grecaptcha.execute(recaptchaSiteKey, { action: 'questionnaire_resend' })
    }

    try {
      await resendLink.mutateAsync({
        assessmentId: decodedToken.assessment_id,
        email: decodedToken.email,
        recaptchaToken,
      })
      setLinkResent(true)
    } catch (err) {
      console.error('error resending questionnaire link', err)
    }
  }, [decodedToken, resendLink])

  const emailMismatch = useMemo(() => {
    if (!token) return false
    const isAuthenticated = !!sessionData?.user
    if (!isAuthenticated) {
      return false
    }

    const anonEmail = decodedToken?.email
    const sessionEmail = sessionData?.user?.email

    // user authenticated already but this is an anon questionnaire so they should be able
    // to fill the questionnaire
    if (!anonEmail) {
      return false
    }

    // if it is not an anon questionnaire and they are logged in, enforce the email from the jwt matches
    // the authenticated user's email
    if (anonEmail !== sessionEmail) {
      return true
    }

    return false
  }, [token, decodedToken, sessionData])

  const { data: questionnaireResponse, isLoading: loading } = useQuestionnaire({
    token,
    enabled: !!token && !emailMismatch && !tokenExpired,
  })

  const questionnaireData = questionnaireResponse?.data?.jsonconfig ?? null
  const savedData = questionnaireResponse?.data?.saved_data ?? null
  const removeBranding = questionnaireResponse?.data?.remove_branding === true
  const customLogoUrl = questionnaireResponse?.data?.logo?.logo_url?.trim() || questionnaireResponse?.data?.logo?.logo_remote_url?.trim() || null
  const submitQuestionnaire = useSubmitQuestionnaire()

  const submitRef = useRef(submitQuestionnaire)

  useEffect(() => {
    submitRef.current = submitQuestionnaire
  }, [submitQuestionnaire])

  // a questionnaire may some day ship its own embedded theme; when it does, honor it and
  // drop the openlane-branded page decorations (see questionnaire-background.css)
  const customTheme = useMemo(() => {
    const theme = (questionnaireData as { theme?: ITheme } | null)?.theme
    return theme && typeof theme === 'object' ? theme : null
  }, [questionnaireData])

  const survey = useMemo(() => {
    if (!questionnaireData || !token) return null
    const surveyModel = createSurveyModel(questionnaireData, customTheme ?? undefined)
    attachSurveyProgressText(surveyModel)

    if (savedData) {
      surveyModel.data = savedData
    }

    return surveyModel
  }, [questionnaireData, token, savedData, customTheme])

  useEffect(() => {
    if (!survey || !token) return

    survey.addNavigationItem({
      id: 'save-draft-btn',
      title: 'Save as Draft',
      enabled: hasTokenEmail,
      visibleIndex: 49,
      action: async () => {
        if (!hasTokenEmail) return

        try {
          const draftPayload = {
            token,
            data: survey.data,
            isDraft: true,
          }
          await submitRef.current.mutateAsync(draftPayload)
        } catch (error) {
          console.error('Error saving draft:', error)
        }
      },
    })

    survey.onCompleting.add(async (sender, options) => {
      try {
        await submitRef.current.mutateAsync({
          token,
          data: sender.data,
        })
        setIsSubmitted(true)
      } catch (error) {
        options.allow = false
        console.error('Error submitting questionnaire:', error)
      }
    })
  }, [survey, token, hasTokenEmail])

  useEffect(() => {
    document.documentElement.toggleAttribute('data-survey-custom-theme', !!customTheme)
    return () => document.documentElement.removeAttribute('data-survey-custom-theme')
  }, [customTheme])

  useEffect(() => {
    if (!token) {
      errorNotification({
        title: 'Missing Token',
        description: 'No authentication token provided. Please check your link.',
      })
      return
    }

    if (emailMismatch) {
      const anonEmail = decodedToken?.email

      if (!anonEmail) {
        errorNotification({
          title: 'Invalid Token',
          description: 'The questionnaire token does not contain a valid email.',
        })
      } else {
        errorNotification({
          title: 'Email Mismatch',
          description: 'The questionnaire token does not match your current logged-in account.',
        })
      }
    }
  }, [token, decodedToken, emailMismatch, errorNotification])

  return (
    <QuestionnaireLayout isLoading={loading} removeBranding={removeBranding} customLogoUrl={customLogoUrl}>
      <QuestionnaireContent
        emailMismatch={emailMismatch}
        tokenExpired={tokenExpired}
        token={token}
        linkResent={linkResent}
        isResendingLink={resendLink.isPending}
        onResendLink={handleResendLink}
        loading={loading}
        hasQuestionnaireData={Boolean(questionnaireData)}
        isSubmitted={isSubmitted}
        survey={survey}
      />
    </QuestionnaireLayout>
  )
}

interface QuestionnaireContentProps {
  emailMismatch: boolean
  tokenExpired: boolean
  token?: string
  linkResent: boolean
  isResendingLink: boolean
  onResendLink: () => void
  loading: boolean
  hasQuestionnaireData: boolean
  isSubmitted: boolean
  survey: Model | null
}

const QuestionnaireContent: React.FC<QuestionnaireContentProps> = ({
  emailMismatch,
  tokenExpired,
  token,
  linkResent,
  isResendingLink,
  onResendLink,
  loading,
  hasQuestionnaireData,
  isSubmitted,
  survey,
}) => {
  if (emailMismatch) {
    return (
      <div className="relative z-20 shadow-2xl bg-white dark:bg-card rounded-lg flex flex-col justify-center mx-auto my-auto py-16 px-12 w-full max-w-lg">
        <div className="flex flex-col items-center space-y-4">
          <p className="text-sm text-destructive font-medium">Access Denied</p>
          <p className="text-sm text-muted-foreground text-center">
            The questionnaire token does not match your current logged-in account. Please log out and use the correct account, or ask the questionnaire creator to resend to your current email.
          </p>
          <div className="text-sm text-muted-foreground text-center">Alternatively, you can contact support.</div>
        </div>
      </div>
    )
  }

  if (tokenExpired && token) {
    return (
      <div className="relative z-20 shadow-2xl bg-white dark:bg-card rounded-lg flex flex-col justify-center mx-auto my-auto py-16 px-12 w-full max-w-lg">
        <div className="flex flex-col items-center space-y-4">
          {linkResent ? (
            <>
              <MailCheck size={37} strokeWidth={1.5} />
              <p className="text-sm font-medium text-center">New Link Sent</p>
              <p className="text-sm text-muted-foreground text-center">
                A new authentication link has been sent to your email. Please check your inbox and use the new link to access the questionnaire.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-destructive font-medium">Link Expired</p>
              <p className="text-sm text-muted-foreground text-center">Your authentication link has expired. Please request a new one to continue.</p>
              <Button onClick={onResendLink} loading={isResendingLink} variant="primary" size="md">
                Request new link
              </Button>
            </>
          )}
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="relative z-20 shadow-2xl bg-white dark:bg-card rounded-lg flex flex-col justify-center mx-auto my-auto py-16 px-12 w-full max-w-lg">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="text-sm text-muted-foreground">Loading questionnaire...</p>
        </div>
      </div>
    )
  }

  if (!hasQuestionnaireData) {
    return (
      <div className="relative z-20 shadow-2xl bg-white dark:bg-card rounded-lg flex flex-col justify-center mx-auto my-auto py-16 px-12 w-full max-w-lg">
        <div className="flex flex-col items-center space-y-4">
          <p className="text-sm text-muted-foreground">Unable to load questionnaire. Please try again later.</p>
        </div>
      </div>
    )
  }

  if (isSubmitted) {
    return (
      <div className="relative z-20 shadow-2xl bg-white dark:bg-card rounded-lg flex flex-col justify-center mx-auto my-auto py-16 px-12 w-full max-w-lg">
        <div className="flex flex-col items-center space-y-4">
          <CircleCheckBig size={37} strokeWidth={1.5} />
          <p className="text-sm font-medium text-center">Questionnaire Submitted Successfully</p>
          <p className="text-sm text-muted-foreground text-center">Thank you for completing the questionnaire. Your response have been submitted successfully.</p>
        </div>
      </div>
    )
  }

  if (!survey) {
    return null
  }

  return (
    <div className="relative z-20 flex flex-col justify-center mx-auto my-auto py-8 w-full max-w-5xl">
      <Survey model={survey} />
    </div>
  )
}
