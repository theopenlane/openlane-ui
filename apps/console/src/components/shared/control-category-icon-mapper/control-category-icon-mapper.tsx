import { createElement } from 'react'
import { cn } from '@theopenlane/ui/lib/utils'
import {
  type LucideIcon,
  Scale,
  Building2,
  ShieldHalf,
  Link,
  Database,
  LockKeyhole,
  BookText,
  FileLock,
  Server,
  Activity,
  Siren,
  RefreshCcw,
  Eye,
  Users,
  Workflow,
  Globe,
  FileCheck,
  Settings,
  ShieldCheck,
} from 'lucide-react'

const categoryIconMap: Record<string, LucideIcon> = {
  'Governance & Policy': Scale,
  'Organizational Context': Building2,
  'Risk Management': ShieldHalf,
  'Supply Chain Security': Link,
  'Asset Management': Database,
  'Access Control': LockKeyhole,
  'Security Awareness & Training': BookText,
  'Data Security': FileLock,
  'Platform & Infrastructure Security': Server,
  'Continuous Monitoring': Activity,
  'Incident Response': Siren,
  Resilience: RefreshCcw,
  'Privacy & Compliance': Eye,
  'Identity Management': Users,
  'Change Management': Workflow,
  'Network Security': Globe,
  'Audit & Assurance': FileCheck,
  'Configuration Management': Settings,
  'Vulnerability Management': ShieldCheck,
}

export const KNOWN_CONTROL_CATEGORIES = Object.keys(categoryIconMap)

const DEFAULT_ICON: LucideIcon = ShieldCheck

export const getControlCategoryIcon = (category: string): LucideIcon => categoryIconMap[category] || DEFAULT_ICON

type ControlCategoryIconProps = {
  category: string
  size?: number
  className?: string
}

export const ControlCategoryIcon = ({ category, size = 20, className }: ControlCategoryIconProps) => createElement(getControlCategoryIcon(category), { size, className: cn('shrink-0', className) })
