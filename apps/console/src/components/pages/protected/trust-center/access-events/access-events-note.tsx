import { Callout } from '@/components/shared/callout/callout'
import { Link } from '@/components/shared/link/link'
import { TRUST_CENTER_FEDRAMP_REQUIREMENTS_DOCS_URL } from '@/constants/docs'

export const AccessEventsNote = () => (
  <Callout variant="info" compact>
    Openlane records an access event each time someone lists, views, or downloads documents or certification data on your trust center, in the browser or through the API. Each event keeps the time,
    the person, the resource, and the address the request came from. Agency users can request their own record from your trust center, and you can download any of it here.{' '}
    <Link href={`${TRUST_CENTER_FEDRAMP_REQUIREMENTS_DOCS_URL}#access-inventory-and-logging`} newTab>
      How access inventory and logging works
    </Link>
  </Callout>
)
