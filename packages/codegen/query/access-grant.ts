import { gql } from 'graphql-request'

export const GET_ACCESS_GRANTS = gql`
  query GetAccessGrants($where: AccessGrantWhereInput, $first: Int, $last: Int, $after: Cursor, $before: Cursor, $orderBy: [AccessGrantOrder!]) {
    accessGrants(where: $where, first: $first, last: $last, after: $after, before: $before, orderBy: $orderBy) {
      edges {
        node {
          id
          email
          name
          companyName
          agency
          subAgency
          status
          scope
          approvalMethod
          grantedAt
          agreementSignedAt
          revokedAt
          expiresAt
          trustCenterID
          trustCenterDocs {
            edges {
              node {
                id
                title
              }
            }
          }
          accessGrantDocuments {
            edges {
              node {
                id
                trustCenterDocID
                approvalMethod
                grantedAt
                grantedByUser {
                  id
                  displayName
                }
              }
            }
          }
        }
      }
      pageInfo {
        endCursor
        hasNextPage
        hasPreviousPage
        startCursor
      }
      totalCount
    }
  }
`

export const APPROVE_ACCESS_GRANT = gql`
  mutation ApproveAccessGrant($approveAccessGrantId: ID!) {
    approveAccessGrant(id: $approveAccessGrantId) {
      accessGrant {
        id
        status
      }
    }
  }
`

export const REVOKE_ACCESS_GRANT = gql`
  mutation RevokeAccessGrant($revokeAccessGrantId: ID!) {
    revokeAccessGrant(id: $revokeAccessGrantId) {
      accessGrant {
        id
        status
      }
    }
  }
`

export const UPDATE_ACCESS_GRANT = gql`
  mutation UpdateAccessGrant($updateAccessGrantId: ID!, $input: UpdateAccessGrantInput!) {
    updateAccessGrant(id: $updateAccessGrantId, input: $input) {
      accessGrant {
        id
      }
    }
  }
`
