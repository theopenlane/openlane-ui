import { useNotification } from '@/hooks/useNotification'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useEffect } from 'react'

interface QuestionnaireLogo {
  logo_url?: string | null
  logo_remote_url?: string | null
}

interface QuestionnaireResponse {
  success: boolean
  data: {
    jsonconfig: Record<string, unknown>
    is_draft?: boolean
    saved_data?: Record<string, unknown>
    logo?: QuestionnaireLogo | null
    remove_branding?: boolean
  }
  message?: string
}

interface UseQuestionnaireParams {
  token?: string
  enabled?: boolean
}

export const useQuestionnaire = ({ token, enabled = true }: UseQuestionnaireParams) => {
  const { errorNotification } = useNotification()

  const resp = useQuery<QuestionnaireResponse>({
    queryKey: ['questionnaire', token],
    enabled: !!token && enabled,
    queryFn: async () => {
      const response = await fetch('/api/questionnaire', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not load questionnaire. Please try again.')
      }

      return result as QuestionnaireResponse
    },
  })

  useEffect(() => {
    if (resp.isError) {
      errorNotification({
        title: 'Failed to Load Questionnaire',
        description: resp.error instanceof Error ? resp.error.message : 'An unexpected error occurred. Please try again.',
      })
    }
  }, [resp.isError, resp.error, errorNotification])

  return resp
}

interface ResendQuestionnaireLinkParams {
  assessmentId: string
  email: string
  recaptchaToken: string
}

interface ResendQuestionnaireLinkResponse {
  success: boolean
  message?: string
}

export const useResendQuestionnaireLink = () => {
  const { errorNotification, successNotification } = useNotification()

  return useMutation<ResendQuestionnaireLinkResponse, Error, ResendQuestionnaireLinkParams>({
    mutationFn: async ({ assessmentId, email, recaptchaToken }) => {
      const response = await fetch('/api/questionnaire/resend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ assessment_id: assessmentId, email, recaptchaToken }),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not resend questionnaire link. Please try again.')
      }

      return result as ResendQuestionnaireLinkResponse
    },
    onSuccess: () => {
      successNotification({
        title: 'Link Sent',
        description: 'A new authentication link has been sent to your email.',
      })
    },
    onError: (error) => {
      errorNotification({
        title: 'Failed to Resend Link',
        description: error.message || 'An unexpected error occurred. Please try again.',
      })
    },
  })
}

interface SubmitQuestionnaireParams {
  token: string
  data: Record<string, unknown>
  isDraft?: boolean
}

interface SubmitQuestionnaireResponse {
  success: boolean
  message?: string
}

export const useSubmitQuestionnaire = () => {
  const { errorNotification, successNotification } = useNotification()

  return useMutation<SubmitQuestionnaireResponse, Error, SubmitQuestionnaireParams>({
    mutationFn: async ({ token, data, isDraft }) => {
      const response = await fetch('/api/questionnaire', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ data, isDraft }),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not submit questionnaire. Please try again.')
      }

      return result as SubmitQuestionnaireResponse
    },
    onSuccess: (_data, variables) => {
      if (variables.isDraft) {
        successNotification({
          title: 'Draft Saved',
          description: 'Your progress has been saved. You can resume later.',
        })
      } else {
        successNotification({
          title: 'Questionnaire Submitted',
          description: 'Your questionnaire has been submitted successfully.',
        })
      }
    },
    onError: (error, variables) => {
      errorNotification({
        title: variables.isDraft ? 'Save Failed' : 'Submission Failed',
        description: error.message || 'An unexpected error occurred. Please try again.',
      })
    },
  })
}
