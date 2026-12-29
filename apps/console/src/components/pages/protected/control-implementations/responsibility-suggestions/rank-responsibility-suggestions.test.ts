import { ControlControlStatus } from '@repo/codegen/src/schema'
import { rankResponsibilitySuggestions, type TResponsibilityRole, type TResponsibilitySourceControl } from './rank-responsibility-suggestions'

type TRankArgs = Parameters<typeof rankResponsibilitySuggestions>[0]

const PLATFORM = { id: 'group-platform', displayName: 'Platform' }
const SECURITY = { id: 'group-security', displayName: 'Security' }
const COMPLIANCE = { id: 'group-compliance', displayName: 'Compliance' }

const control = (refCode: string, overrides: Partial<TResponsibilitySourceControl> = {}): TResponsibilitySourceControl => ({ id: `control-${refCode}`, refCode, ...overrides })

const rank = (role: TResponsibilityRole, controls: TResponsibilitySourceControl[], overrides: Partial<TRankArgs> = {}) =>
  rankResponsibilitySuggestions({ role, controls, totalControls: controls.length, users: [], ...overrides })

const selections = (...args: Parameters<typeof rank>) => rank(...args).map(({ selection }) => `${selection.type}:${selection.value}`)

describe('rankResponsibilitySuggestions role priority', () => {
  const delegateOnThreeOwnerOnOne = [
    control('CC1.1', { delegate: PLATFORM }),
    control('CC1.2', { delegate: PLATFORM }),
    control('CC1.3', { delegate: PLATFORM }),
    control('CC1.4', { controlOwner: SECURITY }),
  ]

  it('ranks the owner of one control above the delegate of three for the owner suggestion', () => {
    expect(selections('owner', delegateOnThreeOwnerOnOne)).toEqual(['group:group-security', 'group:group-platform'])
  })

  it('suggests the delegate as owner when no control has an owner', () => {
    expect(selections('owner', delegateOnThreeOwnerOnOne.slice(0, 3))).toEqual(['group:group-platform'])
  })

  it('ranks the delegate of one control above the owner of three for the delegate suggestion', () => {
    const controls = [
      control('CC1.1', { controlOwner: PLATFORM }),
      control('CC1.2', { controlOwner: PLATFORM }),
      control('CC1.3', { controlOwner: PLATFORM }),
      control('CC1.4', { delegate: SECURITY }),
    ]
    expect(selections('delegate', controls)).toEqual(['group:group-security', 'group:group-platform'])
  })

  it('ranks owners by how many controls they own, not by how many they appear on', () => {
    const controls = [control('CC1.1', { controlOwner: PLATFORM }), control('CC1.2', { controlOwner: SECURITY, delegate: PLATFORM }), control('CC1.3', { controlOwner: SECURITY, delegate: PLATFORM })]
    expect(selections('owner', controls)).toEqual(['group:group-security', 'group:group-platform'])
  })
})

describe('rankResponsibilitySuggestions tie-breaks', () => {
  it('prefers the group linked to more controls when both own the same number', () => {
    const controls = [control('CC1.1', { controlOwner: PLATFORM }), control('CC1.2', { controlOwner: SECURITY }), control('CC1.3', { delegate: SECURITY })]
    expect(selections('owner', controls)).toEqual(['group:group-security', 'group:group-platform'])
  })

  it('then prefers the more mature control status', () => {
    const controls = [control('CC1.1', { controlOwner: PLATFORM, status: ControlControlStatus.NOT_IMPLEMENTED }), control('CC1.2', { controlOwner: SECURITY, status: ControlControlStatus.APPROVED })]
    expect(selections('owner', controls)).toEqual(['group:group-security', 'group:group-platform'])
  })

  it('then prefers the most recently updated control, then the name', () => {
    const controls = [
      control('CC1.1', { controlOwner: SECURITY, updatedAt: '2026-01-01T00:00:00Z' }),
      control('CC1.2', { controlOwner: COMPLIANCE, updatedAt: '2026-01-01T00:00:00Z' }),
      control('CC1.3', { controlOwner: PLATFORM, updatedAt: '2026-06-01T00:00:00Z' }),
    ]
    expect(selections('owner', controls)).toEqual(['group:group-platform', 'group:group-compliance', 'group:group-security'])
  })
})

describe('rankResponsibilitySuggestions user matching', () => {
  const FIRST_ALEX_GROUP = { id: 'group-alex-1', displayName: 'Alex Kim' }
  const SECOND_ALEX_GROUP = { id: 'group-alex-2', displayName: 'Alex Kim' }
  const firstAlex = { id: 'user-alex-1', displayName: 'Alex Kim', groupIds: [FIRST_ALEX_GROUP.id] }
  const secondAlex = { id: 'user-alex-2', displayName: 'Alex Kim', groupIds: [SECOND_ALEX_GROUP.id] }

  it('suggests the member the group is named after, ahead of the group', () => {
    expect(selections('owner', [control('CC1.1', { controlOwner: FIRST_ALEX_GROUP })], { users: [firstAlex] })).toEqual(['user:user-alex-1', 'group:group-alex-1'])
  })

  it('picks the member of the group when two people share a name', () => {
    expect(selections('owner', [control('CC1.1', { controlOwner: SECOND_ALEX_GROUP })], { users: [firstAlex, secondAlex] })).toEqual(['user:user-alex-2', 'group:group-alex-2'])
  })

  it('suggests each namesake for their own group', () => {
    const controls = [control('CC1.1', { controlOwner: SECOND_ALEX_GROUP }), control('CC1.2', { controlOwner: SECOND_ALEX_GROUP }), control('CC1.3', { controlOwner: FIRST_ALEX_GROUP })]
    expect(selections('owner', controls, { users: [firstAlex, secondAlex] })).toEqual(['user:user-alex-2', 'group:group-alex-2', 'user:user-alex-1', 'group:group-alex-1'])
  })

  it('suggests only the group when the person with its name is not a member', () => {
    expect(selections('owner', [control('CC1.1', { controlOwner: SECOND_ALEX_GROUP })], { users: [firstAlex] })).toEqual(['group:group-alex-2'])
  })

  it('suggests only the group when its member has another name', () => {
    const users = [{ ...firstAlex, groupIds: [FIRST_ALEX_GROUP.id, SECURITY.id] }]
    expect(selections('owner', [control('CC1.1', { controlOwner: SECURITY })], { users })).toEqual(['group:group-security'])
  })

  it('suggests only the group when two of its members share its name', () => {
    const users = [firstAlex, { ...secondAlex, groupIds: [FIRST_ALEX_GROUP.id] }]
    expect(selections('owner', [control('CC1.1', { controlOwner: FIRST_ALEX_GROUP })], { users })).toEqual(['group:group-alex-1'])
  })

  it('leaves out the excluded selection only', () => {
    const controls = [control('CC1.1', { controlOwner: FIRST_ALEX_GROUP })]
    expect(selections('owner', controls, { users: [firstAlex], exclude: { type: 'user', value: firstAlex.id } })).toEqual(['group:group-alex-1'])
  })
})

describe('rankResponsibilitySuggestions copy', () => {
  it('counts both roles in the summary and lists the controls per role in the reason', () => {
    const controls = [control('CC1.10', { controlOwner: PLATFORM }), control('CC1.2', { controlOwner: PLATFORM }), control('CC1.3', { delegate: PLATFORM }), control('CC1.4')]
    expect(rank('owner', controls)[0]).toMatchObject({
      summary: '3 of 4 controls',
      hint: '3 of 4 controls',
      reason: 'Platform is the owner of CC1.2 and CC1.10; and the delegate of CC1.3',
    })
  })

  it('uses the ref code as the hint for a single control', () => {
    expect(rank('owner', [control('CC1.1', { delegate: PLATFORM }), control('CC1.2')])[0].hint).toBe('CC1.1')
  })

  it('returns nothing when no control has an owner or delegate', () => {
    expect(rank('owner', [control('CC1.1')])).toEqual([])
  })
})
