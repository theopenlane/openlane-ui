import { createOrgPersistedStore, parseStringUnion, useOrgPersistedState } from '@/lib/storage/org-persisted-store'
import { useOrganization } from '@/hooks/useOrganization'
import { isOneOf } from '@/utils/type-guards'

const CONTEXT_PANEL_STATES = ['expanded', 'collapsed'] as const

type TContextPanelState = (typeof CONTEXT_PANEL_STATES)[number]

const isContextPanelState = isOneOf<TContextPanelState>(CONTEXT_PANEL_STATES)

const riskReviewContextStore = createOrgPersistedStore<TContextPanelState>(
  'risk-review-context',
  (raw) => parseStringUnion(raw, isContextPanelState),
  () => 'expanded',
)

export const useRiskReviewContextOpen = () => {
  const { currentOrgId } = useOrganization()
  const { value, setValue } = useOrgPersistedState(riskReviewContextStore, currentOrgId)
  return { isOpen: value === 'expanded', setIsOpen: (open: boolean) => setValue(open ? 'expanded' : 'collapsed') }
}
