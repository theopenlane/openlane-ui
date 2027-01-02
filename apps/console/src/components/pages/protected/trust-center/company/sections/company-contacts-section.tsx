import { Controller, type FieldErrors, useFormContext } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { FormMessage } from '@theopenlane/ui/form'
import { Input } from '@theopenlane/ui/input'
import { type CompanyFormValues, type ContactFormValues, EMPTY_CONTACT } from '../company-schema'
import { CONTACT_TYPE_SUGGESTIONS } from '../../shared/service-options'
import { type TTrustCenterContact } from '../../shared/setting-json-types'
import { type TSettingSectionProps } from '../../shared/setting-section-page'
import { FedrampInfo, FedrampIssues, FedrampLabel, fedrampAnchor, fedrampIssuesId } from '../../shared/fedramp-guidance'
import { Link } from '@/components/shared/link/link'
import { TRUST_CENTER_FEDRAMP_DATA_DOCS_URL } from '@/constants/docs'

const CONTACT_TYPE_LIST_ID = 'trust-center-contact-types'

type TContactBlocksProps = {
  contacts: ContactFormValues[]
  errors: FieldErrors<CompanyFormValues>['contacts']
  onChange: (contacts: ContactFormValues[]) => void
}

const ContactBlocks = ({ contacts, errors, onChange }: TContactBlocksProps) => {
  const updateContact = (index: number, change: Partial<ContactFormValues>) => onChange(contacts.map((contact, position) => (position === index ? { ...contact, ...change } : contact)))

  return (
    <div className="flex flex-col gap-4">
      <datalist id={CONTACT_TYPE_LIST_ID}>
        {CONTACT_TYPE_SUGGESTIONS.map((suggestion) => (
          <option key={suggestion} value={suggestion} />
        ))}
      </datalist>

      {contacts.map((contact, index) => (
        <div key={index} className="flex flex-col gap-3 rounded-md border p-4">
          <div className="flex items-center justify-between">
            <Badge variant="blue">{contact.type.trim() || 'New contact'}</Badge>
            <button type="button" aria-label="Remove contact" className="text-muted-foreground" onClick={() => onChange(contacts.filter((_, position) => position !== index))}>
              <Trash2 aria-hidden size={16} />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div id={fedrampAnchor(`contacts.${index}.type`)} className="flex scroll-mt-40 flex-col gap-2">
              <FedrampLabel field={`contacts.${index}.type`} htmlFor={`contact-type-${index}`}>
                Contact type
              </FedrampLabel>
              <Input
                id={`contact-type-${index}`}
                list={CONTACT_TYPE_LIST_ID}
                placeholder="Security"
                value={contact.type}
                aria-describedby={fedrampIssuesId(`contacts.${index}.type`)}
                onChange={(event) => updateContact(index, { type: event.target.value })}
              />
              <FormMessage error={errors?.[index]?.type} />
              <FedrampIssues field={`contacts.${index}.type`} />
            </div>
            <div className="flex flex-col gap-2">
              <FedrampLabel field={`contacts.${index}.name`} htmlFor={`contact-name-${index}`}>
                Contact name
              </FedrampLabel>
              <Input id={`contact-name-${index}`} placeholder="Person or team" value={contact.name} onChange={(event) => updateContact(index, { name: event.target.value })} />
            </div>
            <div id={fedrampAnchor(`contacts.${index}.email`)} className="flex scroll-mt-40 flex-col gap-2">
              <FedrampLabel field={`contacts.${index}.email`} htmlFor={`contact-email-${index}`}>
                Contact email
              </FedrampLabel>
              <Input
                id={`contact-email-${index}`}
                placeholder="name@company.com"
                value={contact.email}
                aria-describedby={fedrampIssuesId(`contacts.${index}.email`)}
                onChange={(event) => updateContact(index, { email: event.target.value })}
              />
              <FormMessage error={errors?.[index]?.email} />
              <FedrampIssues field={`contacts.${index}.email`} />
            </div>
          </div>
        </div>
      ))}

      <div>
        <Button type="button" variant="secondary" icon={<Plus size={16} />} iconPosition="left" onClick={() => onChange([...contacts, EMPTY_CONTACT])}>
          Add Contact
        </Button>
      </div>
    </div>
  )
}

const PublishedContacts = ({ contacts }: { contacts: TTrustCenterContact[] }) => {
  if (contacts.length === 0) return <p className="py-2 text-sm text-muted-foreground italic">No contacts provided</p>

  return (
    <div className="flex flex-col gap-3">
      {contacts.map((contact, index) => (
        <div key={index} className="flex flex-wrap items-center gap-3 rounded-md border p-4">
          <Badge variant="blue">{contact.type}</Badge>
          {contact.name && <p className="text-sm">{contact.name}</p>}
          {contact.email && <p className="text-sm text-muted-foreground">{contact.email}</p>}
        </div>
      ))}
    </div>
  )
}

export const CompanyContactsSection = ({ isReadOnly, setting }: TSettingSectionProps) => {
  const {
    control,
    formState: { errors },
  } = useFormContext<CompanyFormValues>()
  const publishedContacts: TTrustCenterContact[] = setting.contacts ?? []

  return (
    <Card id={fedrampAnchor('contacts')} className="scroll-mt-40">
      <CardContent>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <p className="text-base font-medium">Contacts</p>
              <FedrampInfo field="contacts" label="Contacts" />
            </div>
            <p className="text-sm text-inverted-muted-foreground">
              People or teams visitors can reach, shown on your trust center with their contact type. FedRAMP looks for one contact typed exactly Security and one typed exactly Sales.{' '}
              <Link href={`${TRUST_CENTER_FEDRAMP_DATA_DOCS_URL}#contacts`} newTab>
                How contacts are published
              </Link>
            </p>
            <FedrampIssues field="contacts" />
          </div>

          {isReadOnly ? (
            <PublishedContacts contacts={publishedContacts} />
          ) : (
            <Controller control={control} name="contacts" render={({ field }) => <ContactBlocks contacts={field.value} errors={errors.contacts} onChange={field.onChange} />} />
          )}
        </div>
      </CardContent>
    </Card>
  )
}
