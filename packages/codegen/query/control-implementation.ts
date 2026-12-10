import { gql } from 'graphql-request'
import { LINKED_CONTROL_FIELDS } from './control'
import { LINKED_SUBCONTROL_FIELDS } from './subcontrol'

export const CONTROL_IMPLEMENTATION_OWNER_FIELDS = gql`
  fragment ControlImplementationOwnerFields on ControlImplementation {
    internalOwner
    internalOwnerUser {
      id
      displayName
      avatarRemoteURL
    }
    internalOwnerGroup {
      id
      displayName
    }
    internalOwnerIdentityHolder {
      id
      fullName
      email
    }
  }
`

export const CONTROL_IMPLEMENTATION_FIELDS = gql`
  fragment ControlImplementationFields on ControlImplementation {
    id
    title
    details
    status
    implementationDate
    verified
    verificationDate
    ...ControlImplementationOwnerFields
    controls {
      edges {
        node {
          id
          refCode
          description
          referenceFramework
          __typename
        }
      }
    }
    subcontrols {
      edges {
        node {
          id
          refCode
          referenceFramework
          __typename
          control {
            refCode
            description
            id
          }
        }
      }
    }
  }
`
export const GET_ALL_CONTROL_IMPLEMENTATIONS = gql`
  ${CONTROL_IMPLEMENTATION_OWNER_FIELDS}
  ${CONTROL_IMPLEMENTATION_FIELDS}

  query GetAllControlImplementations($where: ControlImplementationWhereInput, $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    controlImplementations(where: $where, first: $first, after: $after, last: $last, before: $before) {
      edges {
        node {
          ...ControlImplementationFields
        }
      }
      pageInfo {
        endCursor
        startCursor
        hasPreviousPage
        hasNextPage
      }
      totalCount
    }
  }
`

export const CONTROL_IMPLEMENTATION_LIST_FIELDS = gql`
  fragment ControlImplementationListFields on ControlImplementation {
    id
    title
    details
    status
    implementationDate
    verified
    verificationDate
    ...ControlImplementationOwnerFields
    controls(first: 1, orderBy: [{ field: ref_code, direction: ASC }]) {
      totalCount
      edges {
        node {
          id
          refCode
          referenceFramework
        }
      }
    }
    subcontrols(first: 1, orderBy: [{ field: ref_code, direction: ASC }]) {
      totalCount
      edges {
        node {
          id
          refCode
          referenceFramework
        }
      }
    }
  }
`

export const GET_CONTROL_IMPLEMENTATIONS_LIST = gql`
  ${CONTROL_IMPLEMENTATION_OWNER_FIELDS}
  ${CONTROL_IMPLEMENTATION_LIST_FIELDS}

  query GetControlImplementationsList($where: ControlImplementationWhereInput) {
    controlImplementations(where: $where) {
      edges {
        node {
          ...ControlImplementationListFields
        }
      }
    }
  }
`

export const CREATE_CONTROL_IMPLEMENTATION = gql`
  mutation CreateControlImplementation($input: CreateControlImplementationInput!) {
    createControlImplementation(input: $input) {
      controlImplementation {
        id
      }
    }
  }
`

export const UPDATE_CONTROL_IMPLEMENTATION = gql`
  mutation UpdateControlImplementation($updateControlImplementationId: ID!, $input: UpdateControlImplementationInput!) {
    updateControlImplementation(id: $updateControlImplementationId, input: $input) {
      controlImplementation {
        id
      }
    }
  }
`

export const DELETE_CONTROL_IMPLEMENTATION = gql`
  mutation DeleteControlImplementation($deleteControlImplementationId: ID!) {
    deleteControlImplementation(id: $deleteControlImplementationId) {
      deletedID
    }
  }
`

export const CONTROL_IMPLEMENTATION_SUMMARY_FIELDS = gql`
  fragment ControlImplementationSummaryFields on ControlImplementation {
    id
    title
    ...ControlImplementationOwnerFields
    delegateName
    delegateUser {
      id
      displayName
    }
    delegateGroup {
      id
      displayName
    }
    delegateIdentityHolder {
      id
      fullName
      email
    }
    status
    implementationDate
    verified
    verificationDate
    tags
    createdAt
    createdBy
    updatedAt
    updatedBy
    controls(orderBy: [{ field: ref_code, direction: ASC }]) {
      edges {
        node {
          id
          refCode
          referenceFramework
        }
      }
    }
    subcontrols(orderBy: [{ field: ref_code, direction: ASC }]) {
      edges {
        node {
          id
          refCode
          referenceFramework
          controlID
        }
      }
    }
  }
`

export const CONTROL_IMPLEMENTATIONS_WITH_FILTER = gql`
  ${CONTROL_IMPLEMENTATION_OWNER_FIELDS}
  ${CONTROL_IMPLEMENTATION_SUMMARY_FIELDS}

  query ControlImplementationsWithFilter($where: ControlImplementationWhereInput, $orderBy: [ControlImplementationOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    controlImplementations(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      pageInfo {
        endCursor
        startCursor
        hasPreviousPage
        hasNextPage
      }
      edges {
        node {
          ...ControlImplementationSummaryFields
        }
      }
    }
  }
`

export const CONTROL_IMPLEMENTATION = gql`
  ${CONTROL_IMPLEMENTATION_OWNER_FIELDS}
  ${CONTROL_IMPLEMENTATION_SUMMARY_FIELDS}

  query ControlImplementation($controlImplementationId: ID!) {
    controlImplementation(id: $controlImplementationId) {
      ...ControlImplementationSummaryFields
      details
    }
  }
`

export const GET_CONTROL_IMPLEMENTATION_ASSOCIATIONS = gql`
  query GetControlImplementationAssociations($controlImplementationId: ID!) {
    controlImplementation(id: $controlImplementationId) {
      id
      controls(orderBy: [{ field: ref_code, direction: ASC }]) {
        totalCount
        edges {
          node {
            id
            refCode
            description
            referenceFramework
            displayID
            __typename
          }
        }
      }
      subcontrols(orderBy: [{ field: ref_code, direction: ASC }]) {
        totalCount
        edges {
          node {
            id
            refCode
            description
            referenceFramework
            displayID
            __typename
            control {
              id
            }
          }
        }
      }
      tasks {
        totalCount
        edges {
          node {
            id
            title
            displayID
            details
            __typename
          }
        }
      }
      evidences: evidence {
        totalCount
        edges {
          node {
            id
            name
            displayID
            description
            __typename
          }
        }
      }
      platforms {
        totalCount
        edges {
          node {
            id
            name
            displayID
            description
            __typename
          }
        }
      }
      systemDetails {
        totalCount
        edges {
          node {
            id
            systemName
            displayID
            __typename
          }
        }
      }
    }
  }
`

export const CONTROL_IMPLEMENTATION_REFERENCE_FIELDS = gql`
  fragment ControlImplementationReferenceFields on ControlImplementation {
    id
    title
    controls {
      edges {
        node {
          refCode
          referenceFramework
        }
      }
    }
    subcontrols {
      edges {
        node {
          refCode
          referenceFramework
        }
      }
    }
  }
`

export const GET_CONTROL_IMPLEMENTATION_LINKED_CONTROLS = gql`
  ${CONTROL_IMPLEMENTATION_REFERENCE_FIELDS}
  ${LINKED_CONTROL_FIELDS}
  ${LINKED_SUBCONTROL_FIELDS}

  query GetControlImplementationLinkedControls($controlImplementationId: ID!, $controlWhere: ControlWhereInput, $subcontrolWhere: SubcontrolWhereInput) {
    controlImplementation(id: $controlImplementationId) {
      id
      controls(where: $controlWhere, orderBy: [{ field: ref_code, direction: ASC }]) {
        totalCount
        edges {
          node {
            ...LinkedControlFields
            controlImplementations(where: { idNEQ: $controlImplementationId }, orderBy: [{ field: updated_at, direction: DESC }]) {
              totalCount
              edges {
                node {
                  ...ControlImplementationReferenceFields
                }
              }
            }
          }
        }
      }
      subcontrols(where: $subcontrolWhere, orderBy: [{ field: ref_code, direction: ASC }]) {
        totalCount
        edges {
          node {
            ...LinkedSubcontrolFields
            controlImplementations(where: { idNEQ: $controlImplementationId }, orderBy: [{ field: updated_at, direction: DESC }]) {
              totalCount
              edges {
                node {
                  ...ControlImplementationReferenceFields
                }
              }
            }
          }
        }
      }
      archivedControls: controls(where: { status: ARCHIVED }) {
        totalCount
        edges {
          node {
            id
          }
        }
      }
      archivedSubcontrols: subcontrols(where: { status: ARCHIVED }) {
        totalCount
      }
    }
  }
`

export const BULK_EDIT_CONTROL_IMPLEMENTATION = gql`
  mutation UpdateBulkControlImplementation($ids: [ID!]!, $input: UpdateControlImplementationInput!) {
    updateBulkControlImplementation(ids: $ids, input: $input) {
      updatedIDs
      notUpdatedIDs
      error
    }
  }
`

export const BULK_DELETE_CONTROL_IMPLEMENTATION = gql`
  mutation DeleteBulkControlImplementation($ids: [ID!]!) {
    deleteBulkControlImplementation(ids: $ids) {
      deletedIDs
      notDeletedIDs
      error
    }
  }
`

export const GET_CONTROL_IMPLEMENTATION_COMMENTS = gql`
  query GetControlImplementationComments($controlImplementationId: ID!) {
    controlImplementation(id: $controlImplementationId) {
      id
      comments(first: 100, orderBy: [{ field: created_at, direction: DESC }]) {
        totalCount
        edges {
          node {
            id
            createdAt
            createdBy
            text
          }
        }
      }
    }
  }
`

export const UPDATE_CONTROL_IMPLEMENTATION_COMMENT = gql`
  mutation UpdateControlImplementationComment($updateControlImplementationCommentId: ID!, $input: UpdateNoteInput!) {
    updateControlImplementationComment(id: $updateControlImplementationCommentId, input: $input) {
      controlImplementation {
        id
      }
    }
  }
`

export const CONTROL_RESPONSIBILITY_SOURCE_FIELDS = gql`
  fragment ControlResponsibilitySourceFields on Control {
    id
    refCode
    status
    updatedAt
    controlOwner {
      id
      displayName
    }
    delegate {
      id
      displayName
    }
  }
`

export const SUBCONTROL_RESPONSIBILITY_SOURCE_FIELDS = gql`
  fragment SubcontrolResponsibilitySourceFields on Subcontrol {
    id
    refCode
    status
    updatedAt
    controlOwner {
      id
      displayName
    }
    delegate {
      id
      displayName
    }
  }
`

export const GET_CONTROL_RESPONSIBILITY_SOURCES = gql`
  ${CONTROL_RESPONSIBILITY_SOURCE_FIELDS}

  query GetControlResponsibilitySources($where: ControlWhereInput, $first: Int, $after: Cursor) {
    controls(where: $where, first: $first, after: $after, orderBy: [{ field: updated_at, direction: DESC }]) {
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          ...ControlResponsibilitySourceFields
        }
      }
    }
  }
`

export const GET_SUBCONTROL_RESPONSIBILITY_SOURCES = gql`
  ${SUBCONTROL_RESPONSIBILITY_SOURCE_FIELDS}

  query GetSubcontrolResponsibilitySources($where: SubcontrolWhereInput, $first: Int, $after: Cursor) {
    subcontrols(where: $where, first: $first, after: $after, orderBy: [{ field: updated_at, direction: DESC }]) {
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          ...SubcontrolResponsibilitySourceFields
        }
      }
    }
  }
`
