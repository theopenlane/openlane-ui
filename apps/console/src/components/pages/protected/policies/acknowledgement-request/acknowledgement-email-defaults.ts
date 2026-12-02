import { type InlineEmailTemplateDraft } from '@/components/pages/protected/communications/email-templates/inline-email-template-creator'

const READ_AND_SIGN = 'Read through each policy, then confirm the acknowledgment statement and sign'

export const POLICY_ACKNOWLEDGEMENT_EMAIL_DRAFT: InlineEmailTemplateDraft = {
  name: 'Policy acknowledgment',
  configData: {
    subject: 'Action needed: {{ .questionnaireName }}',
    preheader: '{{ .orgName }} asked you to read and sign off on company policies',
    title: '{{ if .firstName }}Hi {{ .firstName }}, you{{ else }}You{{ end }} have policies to acknowledge',
    intros: [
      '{{ .orgName }} sent you {{ .questionnaireName }} to read and sign.',
      `{{ if .campaignDueDate }}${READ_AND_SIGN} by {{ .campaignDueDate }}.{{ else }}${READ_AND_SIGN}.{{ end }}`,
      'Questions about a policy? Contact your security team.',
    ],
    buttonText: 'Review Policies',
  },
}
