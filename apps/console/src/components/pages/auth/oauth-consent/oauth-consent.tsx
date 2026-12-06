'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@repo/ui/button'
import { Checkbox } from '@repo/ui/checkbox'
import { Label } from '@repo/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select'
import { AlertTriangle, Building2, ChevronDown, ChevronRight, Eye, PencilLine, ShieldCheck } from 'lucide-react'
import { useOrganization } from '@/hooks/useOrganization'
import { switchOrganization, handleSSORedirect } from '@/lib/user'
import { toHumanLabel } from '@/utils/strings'

type GrantKind = 'USER' | 'ORGANIZATION'
type AccessLevel = 'READ' | 'WRITE'

// OAuthAuthorizationRequest mirrors the core /v1/oauth2/requests response
interface OAuthAuthorizationRequest {
  requestID: string
  clientID: string
  clientName: string
  clientURI?: string
  logoURI?: string
  scopes: string[] | null
  resource?: string
  expiresAt: string
  kind?: GrantKind
  maxAccessLevel?: AccessLevel
  // defaultScopes are pre-selected for a personal connection: what the application's tools need
  defaultScopes?: string[] | null
}

const SCOPE_USER = 'openlane:user'
const SCOPE_READ = 'openlane:read'
const SCOPE_WRITE = 'openlane:write'

// accessRow is one line of the customize table: an object (or "everything") with the
// read and write scopes it can be granted
type AccessRow = { key: string; label: string; read?: string; write?: string }

// accessRows lists what the application asked for, one row per object, so each read and
// write can be removed on its own
const accessRows = (defaults: string[]): AccessRow[] => {
  const rows = new Map<string, AccessRow>()

  if (defaults.includes(SCOPE_READ) || defaults.includes(SCOPE_WRITE)) {
    rows.set('*', {
      key: '*',
      label: 'Everything you can access',
      read: SCOPE_READ,
      write: defaults.includes(SCOPE_WRITE) ? SCOPE_WRITE : undefined,
    })
  }

  defaults.forEach((scope) => {
    const [object = '', verb = ''] = scope.split(':')
    if (object === 'openlane' || !object) return
    const row = rows.get(object) ?? { key: object, label: toHumanLabel(object) }
    row.read = `${object}:read`
    if (verb === 'write' || verb === 'delete') row.write = `${object}:${verb}`
    rows.set(object, row)
  })

  return [...rows.values()].sort((a, b) => (a.key === '*' ? -1 : b.key === '*' ? 1 : a.label.localeCompare(b.label)))
}

// initialSelection ticks everything the application asked for; writes imply reads
const initialSelection = (rows: AccessRow[], defaults: string[]): Set<string> => {
  const set = new Set<string>()
  rows.forEach((row) => {
    if (row.write && defaults.includes(row.write)) set.add(row.write)
    if (row.read && (defaults.includes(row.read) || set.has(row.write ?? ''))) set.add(row.read)
  })
  return set
}

interface ConsentResponse {
  redirectURL?: string
  error?: string
  details?: string
}

// hostOf returns the host of a URL for display, so users see who is really asking
const hostOf = (raw?: string): string => {
  if (!raw) return ''
  try {
    return new URL(raw).host
  } catch {
    return raw
  }
}

// isSafeRedirect only follows https, loopback http, and reverse-domain app schemes;
// core validates this too, the console never navigates to javascript:, data:, etc.
const isSafeRedirect = (raw: string): boolean => {
  try {
    const u = new URL(raw)
    const scheme = u.protocol.replace(':', '').toLowerCase()
    if (scheme === 'https') return true
    if (scheme === 'http') return ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)
    return scheme.includes('.') && !['javascript', 'data', 'vbscript', 'file'].includes(scheme)
  } catch {
    return false
  }
}

const OAuthConsent: React.FC = () => {
  const searchParams = useSearchParams()
  const requestID = searchParams.get('request_id') ?? ''

  const { data: sessionData, update: updateSession } = useSession()
  const queryClient = useQueryClient()
  const { currentOrgId, allOrgs } = useOrganization()

  const [request, setRequest] = useState<OAuthAuthorizationRequest | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState<'approve' | 'deny' | null>(null)
  const [switching, setSwitching] = useState(false)
  // personal connections: the granted scopes, and whether the per-object table is open
  const [personalScopes, setPersonalScopes] = useState<string[]>([])
  const [customizing, setCustomizing] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [selectedScopes, setSelectedScopes] = useState<string[]>([])

  useEffect(() => {
    if (!requestID) {
      setLoadError('This link is missing its authorization request. Start again from the application.')
      return
    }

    let cancelled = false

    const load = async () => {
      try {
        const res = await fetch(`/api/oauth/request?request_id=${encodeURIComponent(requestID)}`)
        const body: OAuthAuthorizationRequest & { error?: string; details?: string } = await res.json()

        if (cancelled) return

        if (!res.ok) {
          setLoadError(body.details ?? body.error ?? 'This authorization request was not found or has expired.')
          return
        }

        setRequest(body)
        // default to what the application's tools need; the user can narrow it
        setPersonalScopes(body.defaultScopes ?? body.scopes ?? [SCOPE_READ])
        setSelectedScopes(body.scopes ?? [])
      } catch {
        if (!cancelled) setLoadError('Unable to load the authorization request. Please try again.')
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [requestID])

  const kind: GrantKind = request?.kind ?? 'USER'
  const switchableOrgs = useMemo(() => allOrgs.filter((o) => o?.node && !o.node.personalOrg), [allOrgs])

  const handleSwitchOrg = async (orgID: string) => {
    if (!orgID || orgID === currentOrgId) return

    setSwitching(true)
    setSubmitError(null)

    try {
      const response = await switchOrganization({ target_organization_id: orgID })

      // organizations that enforce SSO send the user through their identity provider first
      if (handleSSORedirect(response)) return

      if (!response.access_token) {
        setSubmitError(response.message ?? 'Unable to switch organization.')
        return
      }

      if (sessionData) {
        await updateSession({
          user: {
            ...sessionData.user,
            accessToken: response.access_token,
            organization: orgID,
            refreshToken: response.refresh_token,
          },
        })
      }

      requestAnimationFrame(() => queryClient.clear())
    } finally {
      setSwitching(false)
    }
  }

  const defaults = useMemo(() => request?.defaultScopes ?? request?.scopes ?? [], [request])
  const rows = useMemo(() => accessRows(defaults), [defaults])

  const openCustomize = () => {
    setSelected(initialSelection(rows, defaults))
    setCustomizing(true)
  }

  // ticking write ticks read; unticking read unticks write
  const setAccess = (row: AccessRow, column: 'read' | 'write', checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      const scope = row[column]
      if (!scope) return prev
      if (checked) {
        next.add(scope)
        if (column === 'write' && row.read) next.add(row.read)
      } else {
        next.delete(scope)
        if (column === 'read' && row.write) next.delete(row.write)
      }
      return next
    })

  const setColumn = (column: 'read' | 'write', checked: boolean) => rows.forEach((row) => setAccess(row, column, checked))

  const columnState = (column: 'read' | 'write'): boolean | 'indeterminate' => {
    const scopes = rows.map((r) => r[column]).filter((s): s is string => !!s)
    const n = scopes.filter((s) => selected.has(s)).length
    return n === 0 ? false : n === scopes.length ? true : 'indeterminate'
  }

  const grantedPersonalScopes = customizing ? [...(defaults.includes(SCOPE_USER) ? [SCOPE_USER] : []), ...selected] : personalScopes

  const toggle = (setter: React.Dispatch<React.SetStateAction<string[]>>, scope: string, checked: boolean) => setter((prev) => (checked ? [...prev, scope] : prev.filter((s) => s !== scope)))

  const submit = async (approve: boolean) => {
    if (!request) return

    setSubmitting(approve ? 'approve' : 'deny')
    setSubmitError(null)

    try {
      const res = await fetch('/api/oauth/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestID: request.requestID,
          approve,
          kind,
          scopes: kind === 'USER' ? grantedPersonalScopes : selectedScopes,
        }),
      })

      const body: ConsentResponse = await res.json()

      if (!res.ok || !body.redirectURL) {
        setSubmitError(body.details ?? body.error ?? 'Could not complete the authorization.')
        return
      }

      if (!isSafeRedirect(body.redirectURL)) {
        setSubmitError('The application returned an unsafe redirect address.')
        return
      }

      window.location.assign(body.redirectURL)
    } catch {
      setSubmitError('Could not complete the authorization. Please try again.')
    } finally {
      setSubmitting(null)
    }
  }

  if (loadError) {
    return (
      <ConsentShell>
        <div className="flex items-start gap-3">
          <AlertTriangle className="text-destructive mt-0.5 shrink-0" size={20} />
          <div>
            <h1 className="text-lg font-semibold">Authorization unavailable</h1>
            <p className="text-muted-foreground mt-1 text-sm">{loadError}</p>
          </div>
        </div>
      </ConsentShell>
    )
  }

  if (!request) {
    return (
      <ConsentShell>
        <p className="text-muted-foreground text-sm">Loading authorization request…</p>
      </ConsentShell>
    )
  }

  const clientHost = hostOf(request.clientID)
  const busy = submitting !== null || switching
  const canApprove = !!currentOrgId && (kind === 'USER' ? grantedPersonalScopes.some((s) => s !== SCOPE_USER) : selectedScopes.length > 0)
  const summary = summarizeScopes(personalScopes)

  return (
    <ConsentShell>
      <div className="flex items-center gap-3">
        {request.logoURI ? (
          // eslint-disable-next-line @next/next/no-img-element -- arbitrary third-party logo from the client's metadata document; next/image would need every host allowlisted
          <img src={request.logoURI} alt="" className="h-12 w-12 rounded-md border object-contain" referrerPolicy="no-referrer" />
        ) : (
          <div className="bg-muted flex h-12 w-12 items-center justify-center rounded-md border">
            <ShieldCheck size={24} />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-lg font-semibold">{request.clientName} wants to access Openlane</h1>
          {/* the client_id host is the verified identity; the name is self-reported */}
          <p className="text-muted-foreground truncate text-sm">
            from <span className="text-foreground font-medium">{clientHost}</span>
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-2">
        <Label htmlFor="oauth-org">Organization</Label>
        <div className="flex items-center gap-2">
          <Building2 size={16} className="text-muted-foreground shrink-0" />
          <Select value={currentOrgId ?? ''} disabled={busy} onValueChange={(v) => handleSwitchOrg(v)}>
            <SelectTrigger id="oauth-org" className="w-full">
              <SelectValue placeholder="Select an organization" />
            </SelectTrigger>
            <SelectContent>
              {switchableOrgs.map((o) =>
                o?.node?.id ? (
                  <SelectItem key={o.node.id} value={o.node.id}>
                    {o.node.displayName ?? o.node.name}
                  </SelectItem>
                ) : null,
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      {kind === 'USER' ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm">
            {request.clientName} will act <span className="font-medium">as you</span> in this organization. It can only see and do what you can, and stops working if you leave the organization.
          </p>
          {!customizing ? (
            <div className="space-y-3 rounded-md border p-3">
              <div className="flex items-start gap-3 text-sm">
                <Eye size={14} className="mt-1 shrink-0" />
                <div>
                  <div className="font-medium">Read</div>
                  <p className="text-muted-foreground text-xs">{summary.read}</p>
                </div>
              </div>
              {summary.write && (
                <div className="flex items-start gap-3 text-sm">
                  <PencilLine size={14} className="mt-1 shrink-0" />
                  <div>
                    <div className="font-medium">Write</div>
                    <p className="text-muted-foreground text-xs">{summary.write}</p>
                  </div>
                </div>
              )}
              <button type="button" className="text-primary flex items-center gap-1 text-xs hover:underline" disabled={busy} onClick={openCustomize}>
                <ChevronRight size={12} /> Customize
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="overflow-hidden rounded-md border">
                <div className="bg-muted/40 grid grid-cols-[1fr_4rem_4rem] items-center gap-2 border-b px-3 py-2 text-xs font-medium">
                  <span>Object</span>
                  <label className="flex items-center justify-center gap-1.5">
                    <Checkbox checked={columnState('read')} disabled={busy} onCheckedChange={(c) => setColumn('read', c === true)} aria-label="Read all" /> Read
                  </label>
                  <label className="flex items-center justify-center gap-1.5">
                    <Checkbox checked={columnState('write')} disabled={busy || !rows.some((r) => r.write)} onCheckedChange={(c) => setColumn('write', c === true)} aria-label="Write all" /> Write
                  </label>
                </div>
                <div className="max-h-72 divide-y overflow-y-auto">
                  {rows.map((row) => (
                    <div key={row.key} className="grid grid-cols-[1fr_4rem_4rem] items-center gap-2 px-3 py-1.5 text-sm">
                      <span>{row.label}</span>
                      <span className="flex justify-center">
                        {row.read && <Checkbox checked={selected.has(row.read)} disabled={busy} onCheckedChange={(c) => setAccess(row, 'read', c === true)} aria-label={`${row.label} read`} />}
                      </span>
                      <span className="flex justify-center">
                        {row.write && <Checkbox checked={selected.has(row.write)} disabled={busy} onCheckedChange={(c) => setAccess(row, 'write', c === true)} aria-label={`${row.label} write`} />}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <button type="button" className="text-muted-foreground flex items-center gap-1 text-xs hover:underline" disabled={busy} onClick={() => setCustomizing(false)}>
                <ChevronDown size={12} /> Back to defaults
              </button>
            </div>
          )}
          <p className="text-muted-foreground text-xs">Applications can never manage credentials, members, or organization settings.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          <p className="text-sm">
            {request.clientName} will be installed for the <span className="font-medium">whole organization</span> and act as a service account with these permissions. Only organization admins can
            approve this.
          </p>
          <div className="max-h-56 space-y-2 overflow-y-auto rounded-md border p-3">
            {(request.scopes ?? []).map((scope) => (
              <label key={scope} className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={selectedScopes.includes(scope)} disabled={busy} onCheckedChange={(checked) => toggle(setSelectedScopes, scope, checked === true)} />
                <code className="text-xs">{scope}</code>
              </label>
            ))}
          </div>
        </div>
      )}

      {request.resource && <p className="text-muted-foreground mt-4 text-xs">Access will be granted for {hostOf(request.resource)}.</p>}

      {submitError && (
        <p className="text-destructive mt-4 text-sm" role="alert">
          {submitError}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-2">
        <Button variant="outline" disabled={busy} loading={submitting === 'deny'} onClick={() => submit(false)}>
          Deny
        </Button>
        <Button variant="primary" disabled={busy || !canApprove} loading={submitting === 'approve'} onClick={() => submit(true)}>
          Approve
        </Button>
      </div>

      <p className="text-muted-foreground mt-4 text-xs">You can revoke this access at any time. Only approve applications you trust.</p>
    </ConsentShell>
  )
}

// summarizeScopes describes personal scopes in a sentence each for read and write
const summarizeScopes = (scopes: string[]): { read: string; write?: string } => {
  const set = new Set(scopes)
  const objectsWith = (verbs: string[]) => [...new Set(scopes.filter((s) => verbs.includes(s.split(':')[1] ?? '') && !s.startsWith('openlane:')).map((s) => toHumanLabel(s.split(':')[0] ?? '')))]
  const list = (items: string[]) => (items.length > 8 ? `${items.slice(0, 8).join(', ')}, and ${items.length - 8} more` : items.join(', '))

  if (set.has(SCOPE_WRITE)) return { read: 'Everything you can access', write: 'Anything you can change' }

  const writes = objectsWith(['write', 'delete'])
  const read = set.has(SCOPE_READ) ? 'Everything you can access' : list([...new Set([...objectsWith(['read']), ...writes])]) || 'Nothing'

  return { read, write: writes.length > 0 ? list(writes) : undefined }
}

const ConsentShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex min-h-screen w-full items-center justify-center p-4">
    <div className="bg-card w-full max-w-lg rounded-lg border p-6 shadow-sm">{children}</div>
  </div>
)

export default OAuthConsent
