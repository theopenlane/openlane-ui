import { gql } from 'graphql-request'

export const GET_ALL_SHARE_LINKS = gql`
  query ShareLinksWithFilter($where: ShareLinkWhereInput, $orderBy: [ShareLinkOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    shareLinks(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      edges {
        node {
          createdAt
          createdBy
          expiresAt
          id
          landingPage
          maxUses
          name
          requireSession
          revokedAt
          updatedAt
          updatedBy
          updatedByImpersonator
          url
          useCount
        }
      }
      pageInfo {
        endCursor
        startCursor
        hasPreviousPage
        hasNextPage
      }
    }
  }
`

export const SHARE_LINK = gql`
  query ShareLink($shareLinkId: ID!) {
    shareLink(id: $shareLinkId) {
      createdAt
      createdBy
      expiresAt
      id
      landingPage
      maxUses
      name
      requireSession
      revokedAt
      updatedAt
      updatedBy
      updatedByImpersonator
      url
      useCount
    }
  }
`

export const CREATE_SHARE_LINK = gql`
  mutation CreateShareLink($input: CreateShareLinkInput!) {
    createShareLink(input: $input) {
      shareLink {
        id
      }
    }
  }
`

export const UPDATE_SHARE_LINK = gql`
  mutation UpdateShareLink($updateShareLinkId: ID!, $input: UpdateShareLinkInput!) {
    updateShareLink(id: $updateShareLinkId, input: $input) {
      shareLink {
        id
      }
    }
  }
`

export const DELETE_SHARE_LINK = gql`
  mutation DeleteShareLink($deleteShareLinkId: ID!) {
    deleteShareLink(id: $deleteShareLinkId) {
      deletedID
    }
  }
`
