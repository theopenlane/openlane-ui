import { Controller, type FieldErrors, useFormContext } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import { Badge } from '@theopenlane/ui/badge'
import { Button } from '@theopenlane/ui/button'
import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { FormMessage } from '@theopenlane/ui/form'
import { Input } from '@theopenlane/ui/input'
import { Label } from '@theopenlane/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@theopenlane/ui/select'
import { Textarea } from '@theopenlane/ui/textarea'
import { formatDateOnly } from '@/utils/date'
import { EMPTY_SERVICE, type ServiceFormValues, type ServicesFormValues } from '../services-schema'
import { DateInput } from '../../shared/date-input'
import { type TTrustCenterService } from '../../shared/setting-json-types'
import { type TSettingSectionProps } from '../../shared/setting-section-page'
import { FedrampInfo, FedrampIssues, FedrampLabel, fedrampAnchor, fedrampIssuesId } from '../../shared/fedramp-guidance'
import { Link } from '@/components/shared/link/link'
import { TRUST_CENTER_FEDRAMP_DATA_DOCS_URL } from '@/constants/docs'

const NOT_SHOWN = 'NOT_SHOWN'
const YES = 'YES'
const NO = 'NO'

type TTriStateLabels = { yes: string; no: string }

const SCOPE_LABELS: TTriStateLabels = { yes: 'In scope', no: 'Out of scope' }
const CERTIFICATION_LABELS: TTriStateLabels = { yes: 'Certified', no: 'Not certified' }

const toTriState = (value: boolean | null): string => {
  switch (value) {
    case true:
      return YES
    case false:
      return NO
    default:
      return NOT_SHOWN
  }
}

const fromTriState = (value: string): boolean | null => (value === NOT_SHOWN ? null : value === YES)

type TTriStateSelectProps = {
  id: string
  value: boolean | null
  labels: TTriStateLabels
  onChange: (value: boolean | null) => void
}

const TriStateSelect = ({ id, value, labels, onChange }: TTriStateSelectProps) => (
  <Select value={toTriState(value)} onValueChange={(next) => onChange(fromTriState(next))}>
    <SelectTrigger id={id}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value={NOT_SHOWN}>Not shown</SelectItem>
      <SelectItem value={YES}>{labels.yes}</SelectItem>
      <SelectItem value={NO}>{labels.no}</SelectItem>
    </SelectContent>
  </Select>
)

const TriStateBadge = ({ value, labels }: { value?: boolean | null; labels: TTriStateLabels }) => {
  if (value === null || value === undefined) return null

  return <Badge variant={value ? 'green' : 'outline'}>{value ? labels.yes : labels.no}</Badge>
}

type TServiceBlocksProps = {
  services: ServiceFormValues[]
  errors: FieldErrors<ServicesFormValues>['services']
  onChange: (services: ServiceFormValues[]) => void
}

const ServiceBlocks = ({ services, errors, onChange }: TServiceBlocksProps) => {
  const updateService = (index: number, change: Partial<ServiceFormValues>) => onChange(services.map((service, position) => (position === index ? { ...service, ...change } : service)))

  return (
    <div className="flex flex-col gap-4">
      {services.map((service, index) => (
        <div key={index} className="flex flex-col gap-4 rounded-md border p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">{service.name.trim() || 'New service'}</p>
            <Button type="button" variant="icon" aria-label="Remove service" onClick={() => onChange(services.filter((_, position) => position !== index))}>
              <Trash2 aria-hidden size={16} />
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div id={fedrampAnchor(`services.${index}.name`)} className="flex scroll-mt-40 flex-col gap-2">
              <FedrampLabel field={`services.${index}.name`} htmlFor={`service-name-${index}`}>
                Service name
              </FedrampLabel>
              <Input
                id={`service-name-${index}`}
                placeholder="Service name"
                value={service.name}
                aria-describedby={fedrampIssuesId(`services.${index}.name`)}
                onChange={(event) => updateService(index, { name: event.target.value })}
              />
              <FormMessage error={errors?.[index]?.name} />
              <FedrampIssues field={`services.${index}.name`} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`service-security-category-${index}`}>Security category</Label>
              <Input
                id={`service-security-category-${index}`}
                placeholder="Moderate"
                value={service.securityCategory}
                onChange={(event) => updateService(index, { securityCategory: event.target.value })}
              />
            </div>
          </div>
          <div id={fedrampAnchor(`services.${index}.description`)} className="flex scroll-mt-40 flex-col gap-2">
            <FedrampLabel field={`services.${index}.description`} htmlFor={`service-description-${index}`}>
              Service description
            </FedrampLabel>
            <Textarea
              id={`service-description-${index}`}
              placeholder="Briefly describe this service"
              value={service.description}
              aria-describedby={fedrampIssuesId(`services.${index}.description`)}
              onChange={(event) => updateService(index, { description: event.target.value })}
            />
            <FedrampIssues field={`services.${index}.description`} />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex flex-col gap-2">
              <FedrampLabel field={`services.${index}.dateAvailable`} htmlFor={`service-date-available-${index}`}>
                Date available
              </FedrampLabel>
              <DateInput
                id={`service-date-available-${index}`}
                labelId={`service-date-available-${index}-label`}
                name={`service-date-available-${index}`}
                value={service.dateAvailable}
                onChange={(dateAvailable) => updateService(index, { dateAvailable })}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`service-scope-${index}`}>Scope</Label>
              <TriStateSelect id={`service-scope-${index}`} value={service.inScope} labels={SCOPE_LABELS} onChange={(inScope) => updateService(index, { inScope })} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`service-certification-${index}`}>Certification</Label>
              <TriStateSelect id={`service-certification-${index}`} value={service.certified} labels={CERTIFICATION_LABELS} onChange={(certified) => updateService(index, { certified })} />
            </div>
          </div>
        </div>
      ))}

      <div>
        <Button type="button" variant="secondary" icon={<Plus size={16} />} iconPosition="left" onClick={() => onChange([...services, EMPTY_SERVICE])}>
          Add Service
        </Button>
      </div>
    </div>
  )
}

const PublishedServices = ({ services }: { services: TTrustCenterService[] }) => {
  if (services.length === 0) return <p className="py-2 text-sm text-muted-foreground italic">No services provided</p>

  return (
    <div className="flex flex-col gap-3">
      {services.map((service, index) => (
        <div key={index} className="flex flex-col gap-2 rounded-md border p-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium">{service.name}</p>
            <TriStateBadge value={service.inScope} labels={SCOPE_LABELS} />
            <TriStateBadge value={service.certified} labels={CERTIFICATION_LABELS} />
          </div>
          {service.description && <p className="text-sm text-muted-foreground wrap-break-word">{service.description}</p>}
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            {service.securityCategory && <p>Security category: {service.securityCategory}</p>}
            {service.dateAvailable && <p>Available: {formatDateOnly(service.dateAvailable)}</p>}
          </div>
        </div>
      ))}
    </div>
  )
}

export const ServiceDetailsSection = ({ isReadOnly, setting }: TSettingSectionProps) => {
  const {
    control,
    formState: { errors },
  } = useFormContext<ServicesFormValues>()
  const publishedServices: TTrustCenterService[] = setting.services ?? []

  return (
    <Card id={fedrampAnchor('services')} className="scroll-mt-40">
      <CardContent>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <p className="text-base font-medium">Service details</p>
              <FedrampInfo field="services" label="Service details" />
            </div>
            <p className="text-sm text-inverted-muted-foreground">
              List the named services within your offering. Scope and certification labels only show when you set them. FedRAMP needs a description for each service you list.{' '}
              <Link href={`${TRUST_CENTER_FEDRAMP_DATA_DOCS_URL}#certified-services`} newTab>
                How services are published
              </Link>
            </p>
          </div>

          {isReadOnly ? (
            <PublishedServices services={publishedServices} />
          ) : (
            <Controller control={control} name="services" render={({ field }) => <ServiceBlocks services={field.value} errors={errors.services} onChange={field.onChange} />} />
          )}
        </div>
      </CardContent>
    </Card>
  )
}
