import { Link } from '@/components/shared/link/link'
import { PropertyRow } from '@/components/shared/property-row/property-row'

export const LinkedProperty = ({ label, href, value, icon }: { label: string; href: string; value: string; icon: React.ReactNode }) => (
  <PropertyRow icon={icon} label={label}>
    <Link href={href}>{value}</Link>
  </PropertyRow>
)
