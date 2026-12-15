'use client'

import React, { useId, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Input } from '@theopenlane/ui/input'
import { FormMessage } from '@theopenlane/ui/form'
import { Button } from '@theopenlane/ui/button'
import { SendHorizontal } from 'lucide-react'
import { useSendCampaignTestEmail } from '@/lib/graphql-hooks/campaign'
import { useGetCurrentUser } from '@/lib/graphql-hooks/user'
import { useNotification } from '@/hooks/useNotification'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { isValidEmail } from '@/lib/validators'
import { Callout } from '@/components/shared/callout/callout'

const MAX_TEST_RECIPIENTS = 5

interface SendTestEmailFormProps {
  campaignId: string
  onClose: () => void
}

export const SendTestEmailForm: React.FC<SendTestEmailFormProps> = ({ campaignId, onClose }) => {
  const { data: session } = useSession()
  const [value, setValue] = useState<string>(session?.user?.email ?? '')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const recipientsId = useId()
  const firstNameId = useId()
  const lastNameId = useId()
  const { data: userData } = useGetCurrentUser(session?.user?.userId)

  const { mutateAsync: sendTest, isPending } = useSendCampaignTestEmail()
  const { successNotification, errorNotification } = useNotification()

  const emails = [
    ...new Map(
      value
        .split(/[\s,;]+/)
        .filter(Boolean)
        .map((email) => [email.toLowerCase(), email]),
    ).values(),
  ]
  const exceedsLimit = emails.length > MAX_TEST_RECIPIENTS
  const hasInvalidEmail = emails.some((email) => !isValidEmail(email))
  const allValid = emails.length > 0 && !hasInvalidEmail && !exceedsLimit

  const isOnlyCurrentUser = emails.length === 1 && emails[0].toLowerCase() === session?.user?.email?.toLowerCase()
  const usesMemberName = isOnlyCurrentUser && !firstName.trim() && !lastName.trim()
  const memberName = usesMemberName ? userData?.user : undefined

  const handleSend = async () => {
    if (!allValid) return
    try {
      const recipients = emails.map((email) => ({ email, firstName: firstName.trim() || undefined, lastName: lastName.trim() || undefined }))
      const result = await sendTest({ input: { campaignID: campaignId, recipients } })
      const { queuedCount, skippedCount } = result.sendCampaignTestEmail
      successNotification({ title: 'Test email sent', description: `Queued ${queuedCount}${skippedCount ? `, skipped ${skippedCount}` : ''}.` })
      onClose()
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    }
  }

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium" htmlFor={recipientsId}>
          Send to
        </label>
        <span className="text-xs text-muted-foreground">Enter email address(es) separated by commas</span>
        <Input id={recipientsId} value={value} onChange={(e) => setValue(e.currentTarget.value)} placeholder="you@example.com" />
        {value.trim() !== '' && hasInvalidEmail && <FormMessage>Enter one or more valid email addresses.</FormMessage>}
        {exceedsLimit && <FormMessage>You can send a test email to a maximum of {MAX_TEST_RECIPIENTS} recipients.</FormMessage>}
        {!hasInvalidEmail && !exceedsLimit && <p className="text-xs text-muted-foreground">Your email address is prefilled. Add other email addresses if needed.</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium" htmlFor={firstNameId}>
              First name
            </label>
            <Input id={firstNameId} value={firstName} onChange={(e) => setFirstName(e.currentTarget.value)} placeholder={memberName?.firstName ?? ''} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium" htmlFor={lastNameId}>
              Last name
            </label>
            <Input id={lastNameId} value={lastName} onChange={(e) => setLastName(e.currentTarget.value)} placeholder={memberName?.lastName ?? ''} />
          </div>
        </div>
        <span className="text-xs text-muted-foreground">Applies to every recipient above. Leave both blank to use each organization member&apos;s own name.</span>
      </div>

      <Callout variant="info" title="About test emails" compact>
        You can send a test to a maximum of {MAX_TEST_RECIPIENTS} recipients. Test emails include a special banner so recipients know this is a test, and responses from test emails are not included in
        campaign results.
      </Callout>

      <div className="flex items-center justify-end gap-2">
        <Button variant="secondary" type="button" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button variant="primary" type="button" icon={<SendHorizontal size={16} />} iconPosition="left" onClick={handleSend} disabled={!allValid || isPending}>
          {isPending ? 'Sending...' : 'Send Test Email'}
        </Button>
      </div>
    </>
  )
}
