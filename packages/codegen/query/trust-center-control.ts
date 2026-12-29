import { gql } from 'graphql-request'

export const GET_TRUST_CENTER_CONTROLS = gql`
  query GetTrustCenterControls($where: ControlWhereInput, $first: Int, $after: Cursor, $withRelatedControls: Boolean!) {
    controls(where: $where, orderBy: [{ field: ref_code, direction: ASC }], first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          refCode
          title
          description
          category
          tags
          referenceFramework
          trustCenterVisibility
          relatedControls @include(if: $withRelatedControls) {
            id
            refCode
            referenceFramework
            status
            isSubcontrol
          }
        }
      }
    }
  }
`

export const GET_PUBLIC_REPRESENTATION_CONTROLS = gql`
  query GetPublicRepresentationControls($where: ControlWhereInput, $first: Int, $after: Cursor) {
    controls(where: $where, orderBy: [{ field: ref_code, direction: ASC }], first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          refCode
          title
          category
          publicRepresentation
          referenceFramework
          relatedControls {
            id
            refCode
            referenceFramework
            isSubcontrol
          }
        }
      }
    }
  }
`

export const GET_TRUST_CENTER_CONTROL_LINKS = gql`
  query GetTrustCenterControlLinks($where: MappedControlWhereInput, $trustCenterControlWhere: ControlWhereInput, $first: Int, $after: Cursor) {
    mappedControls(where: $where, first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          fromSubcontrols {
            totalCount
          }
          toSubcontrols {
            totalCount
          }
          allToControls: toControls {
            totalCount
          }
          fromControls {
            totalCount
            edges {
              node {
                id
                refCode
                title
                referenceFramework
                relatedControls {
                  id
                  refCode
                  referenceFramework
                  isSubcontrol
                }
              }
            }
          }
          toControls(where: $trustCenterControlWhere) {
            edges {
              node {
                id
                refCode
                title
                description
                trustCenterVisibility
              }
            }
          }
        }
      }
    }
  }
`

export const CREATE_TRUST_CENTER_CONTROL_FROM_CONTROL = gql`
  mutation CreateTrustCenterControlFromControl($controlID: ID!, $trustCenterVisibility: ControlTrustCenterControlVisibility) {
    createTrustCenterControlFromControl(controlID: $controlID, trustCenterVisibility: $trustCenterVisibility) {
      control {
        id
      }
    }
  }
`
