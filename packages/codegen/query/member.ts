import { gql } from 'graphql-request'

export const UPDATE_USER_ROLE_IN_ORG = gql`
  mutation UpdateUserRoleInOrg($updateOrgMemberId: ID!, $input: UpdateOrgMembershipInput!) {
    updateOrgMembership(id: $updateOrgMemberId, input: $input) {
      orgMembership {
        id
        role
        userID
        organizationID
        ssoExempt
        ssoExemptReason
        tfaEnforced
        tfaEnforcedReason
      }
    }
  }
`

export const REMOVE_USER_FROM_ORG = gql`
  mutation RemoveUserFromOrg($deleteOrgMembershipId: ID!) {
    deleteOrgMembership(id: $deleteOrgMembershipId) {
      deletedID
    }
  }
`

export const GET_ORG_MEMBERSHIPS = gql`
  query OrgMemberships($after: Cursor, $first: Int, $before: Cursor, $last: Int, $where: OrgMembershipWhereInput, $orderBy: [OrgMembershipOrder!]) {
    orgMemberships(after: $after, first: $first, before: $before, last: $last, where: $where, orderBy: $orderBy) {
      pageInfo {
        endCursor
        hasNextPage
        hasPreviousPage
        startCursor
      }
      totalCount
      edges {
        node {
          id
          createdAt
          role
          additionalRoles
          ssoExempt
          ssoExemptReason
          tfaEnforced
          tfaEnforcedReason
          user {
            id
            displayName
            authProvider
            avatarRemoteURL
            email
            role
            createdAt
            avatarLocalFileID
          }
        }
      }
    }
  }
`

export const GET_ORG_USER_LIST = gql`
  query OrgMembershipsByIds($where: OrgMembershipWhereInput) {
    orgMemberships(where: $where) {
      edges {
        node {
          user {
            id
            displayName
            avatarRemoteURL
            avatarLocalFileID
          }
        }
      }
    }
  }
`

export const GET_ORG_MEMBERSHIPS_EXPORT = gql`
  query OrgMembershipsExport($where: OrgMembershipWhereInput, $orderBy: [OrgMembershipOrder!], $first: Int, $after: Cursor) {
    orgMemberships(where: $where, orderBy: $orderBy, first: $first, after: $after) {
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          id
          createdAt
          role
          additionalRoles
          ssoExempt
          ssoExemptReason
          tfaEnforced
          tfaEnforcedReason
          user {
            id
            displayName
            email
            authProvider
          }
        }
      }
    }
  }
`

export const GET_ORG_MEMBER_NAMES = gql`
  query GetOrgMemberNames($where: OrgMembershipWhereInput, $first: Int) {
    orgMemberships(where: $where, first: $first) {
      edges {
        node {
          id
          user {
            id
            displayName
          }
        }
      }
    }
  }
`

export const GET_ORG_MEMBER_GROUPS = gql`
  query GetOrgMemberGroups($where: OrgMembershipWhereInput, $groupWhere: GroupWhereInput, $first: Int, $after: Cursor) {
    orgMemberships(where: $where, first: $first, after: $after) {
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          id
          user {
            id
            displayName
            groups(where: $groupWhere, first: $first) {
              edges {
                node {
                  id
                }
              }
            }
          }
        }
      }
    }
  }
`
