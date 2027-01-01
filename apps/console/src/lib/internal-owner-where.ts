import { type AssetWhereInput, type ControlImplementationWhereInput } from '@repo/codegen/src/schema'

export const internallyOwnedByWhere = (userId: string) => {
  const ownedByUser = { internalOwnerUserID: userId } satisfies AssetWhereInput satisfies ControlImplementationWhereInput
  const ownedByUsersGroup = { hasInternalOwnerGroupWith: [{ hasMembersWith: [{ userID: userId }] }] } satisfies AssetWhereInput satisfies ControlImplementationWhereInput
  const ownedByUsersPersonnel = { hasInternalOwnerIdentityHolderWith: [{ userID: userId }] } satisfies AssetWhereInput satisfies ControlImplementationWhereInput
  return { or: [ownedByUser, ownedByUsersGroup, ownedByUsersPersonnel] }
}
