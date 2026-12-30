import { type GqlError } from '@/types'
import { toast } from '@theopenlane/ui/use-toast'
import { type ToastActionElement } from '@theopenlane/ui/toast'
import type React from 'react'
import { useCallback } from 'react'

const defaultDuration = 5000

type TNotificationVariant = 'default' | 'info' | 'info2' | 'warning' | 'error' | 'success'

export type TSuccessProps = {
  title?: string
  description?: string | React.ReactNode
  variant?: TNotificationVariant
  duration?: number
  action?: ToastActionElement
}

export type TErrorProps = {
  title?: string
  description?: string
  gqlError?: GqlError
  variant?: TNotificationVariant
  duration?: number
  action?: ToastActionElement
}

type TShowProps = Pick<TSuccessProps, 'title' | 'description' | 'duration' | 'action'>

export function useNotification() {
  const handleShowNotification = useCallback((variant: TNotificationVariant, { title, description, duration, action }: TShowProps) => {
    toast({
      variant,
      duration,
      action,
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
    })
  }, [])

  const handleSuccess = useCallback((props: TSuccessProps) => handleShowNotification('success', { ...props, duration: props.duration ?? defaultDuration }), [handleShowNotification])

  const handleWarning = useCallback((props: TSuccessProps) => handleShowNotification('warning', { ...props, duration: props.duration ?? defaultDuration }), [handleShowNotification])

  const handleInfo = useCallback((props: TSuccessProps) => handleShowNotification('info', { ...props, duration: props.duration ?? defaultDuration }), [handleShowNotification])

  const handleInfo2 = useCallback((props: TSuccessProps) => handleShowNotification('info2', { ...props, duration: props.duration ?? defaultDuration }), [handleShowNotification])

  const handleError = useCallback(
    (props: TErrorProps) => {
      let description = props.description ?? ''
      if (props.gqlError) {
        const messages: string[] = []

        if (props.gqlError.graphQLErrors) {
          props.gqlError.graphQLErrors.forEach((graphQLError) => {
            const path = graphQLError.path?.join('.') ?? ''
            messages.push(path + ' ' + graphQLError.message)
          })
        }

        if (props.gqlError.networkError) {
          messages.push(props.gqlError.networkError.message)
        }

        description = messages.join('\n')
      }

      handleShowNotification('error', { title: props.title, description, duration: props.duration, action: props.action })
    },
    [handleShowNotification],
  )

  return {
    successNotification: handleSuccess,
    errorNotification: handleError,
    warningNotification: handleWarning,
    infoNotification: handleInfo,
    info2Notification: handleInfo2,
  }
}
