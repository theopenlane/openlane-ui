import { gql } from 'graphql-request'

export const GET_ALL_SUBCONTROLS = gql`
  query GetAllSubcontrols($where: SubcontrolWhereInput, $after: Cursor, $first: Int) {
    subcontrols(where: $where, after: $after, first: $first) {
      edges {
        node {
          __typename
          id
          displayID
          description
          refCode
          referenceFramework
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

export const GET_SUBCONTROL_BY_ID = gql`
  query GetSubcontrolById($subcontrolId: ID!) {
    subcontrol(id: $subcontrolId) {
      __typename
      id
      category
      refCode
      subcategory
      mappedCategories
      status
      tags
      description
      descriptionJSON
      implementationGuidance
      exampleEvidence
      evidenceRequests
      controlQuestions
      assessmentMethods
      assessmentObjectives
      testingProcedures
      references
      displayID
      source
      controlOriginName
      subcontrolKindName
      publicRepresentation
      auditorReferenceID
      referenceID
      referenceFramework
      title
      control {
        refCode
        id
      }
      controlObjectives {
        edges {
          node {
            id
            status
            desiredOutcome
            name
            displayID
            controls {
              edges {
                node {
                  id
                }
              }
            }
          }
        }
      }

      controlImplementations {
        edges {
          node {
            details
            status
            verificationDate
          }
        }
      }

      evidence {
        edges {
          node {
            id
            displayID
            name
            creationDate
          }
        }
      }

      delegate {
        id
        displayName
        logoURL
        gravatarLogoURL
        avatarFile {
          base64
        }
      }

      controlOwner {
        id
        displayName
        logoURL
        gravatarLogoURL
        avatarFile {
          base64
        }
      }
      responsibleParty {
        id
        displayName
        name
        logoFile {
          base64
        }
      }
    }
  }
`
export const GET_SUBCONTROL_ASSOCIATIONS_BY_ID = gql`
  query GetSubcontrolAssociationsById($subcontrolId: ID!) {
    subcontrol(id: $subcontrolId) {
      id
      refCode
      internalPolicies {
        totalCount
        edges {
          node {
            id
            name
            displayID
            approver {
              gravatarLogoURL
              logoURL
              displayName
              avatarFile {
                base64
              }
            }
          }
        }
      }
      procedures {
        totalCount
        edges {
          node {
            id
            name
            displayID
            approver {
              gravatarLogoURL
              logoURL
              displayName
              avatarFile {
                base64
              }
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
            assignee {
              displayName
              avatarFile {
                base64
              }
              avatarRemoteURL
            }
          }
        }
      }
      risks {
        totalCount
        edges {
          node {
            id
            name
            displayID
            details
          }
        }
      }
      assets {
        edges {
          node {
            id
            name
            displayName
          }
        }
        totalCount
      }
      entities {
        edges {
          node {
            id
            name
            displayName
          }
        }
        totalCount
      }
      identityHolders {
        edges {
          node {
            id
            fullName
            displayID
            identityHolderType
            title
          }
        }
        totalCount
      }
      vulnerabilities {
        edges {
          node {
            id
            cveID
            externalID
            displayName
            displayID
          }
        }
        totalCount
      }
      findings {
        edges {
          node {
            id
            displayName
            displayID
          }
        }
        totalCount
      }
    }
  }
`

export const GET_SUBCONTROL_EVIDENCE_ASSOCIATIONS = gql`
  query GetSubcontrolEvidenceAssociations($subcontrolId: ID!) {
    subcontrol(id: $subcontrolId) {
      evidences: evidence {
        edges {
          node {
            id
            name
            displayID
            description
          }
        }
        totalCount
      }
    }
  }
`

export const UPDATE_SUBCONTROL = gql`
  mutation updateSubcontrol($updateSubcontrolId: ID!, $input: UpdateSubcontrolInput!) {
    updateSubcontrol(id: $updateSubcontrolId, input: $input) {
      subcontrol {
        id
      }
    }
  }
`

export const BULK_EDIT_SUBCONTROL = gql`
  mutation UpdateBulkSubcontrol($ids: [ID!]!, $input: UpdateSubcontrolInput!) {
    updateBulkSubcontrol(ids: $ids, input: $input) {
      updatedIDs
      notUpdatedIDs
      error
    }
  }
`

export const DELETE_SUBCONTROL = gql`
  mutation DeleteSubcontrol($deleteSubcontrolId: ID!) {
    deleteSubcontrol(id: $deleteSubcontrolId) {
      deletedID
    }
  }
`
export const CREATE_SUBCONTROL = gql`
  mutation CreateSubcontrol($input: CreateSubcontrolInput!) {
    createSubcontrol(input: $input) {
      subcontrol {
        id
      }
    }
  }
`

export const GET_SUBCONTROLS_PAGINATED = gql`
  query GetSubcontrolsPaginated($where: SubcontrolWhereInput, $after: Cursor, $before: Cursor, $first: Int, $last: Int) {
    subcontrols(where: $where, after: $after, before: $before, first: $first, last: $last) {
      totalCount
      edges {
        node {
          __typename
          id
          refCode
          description
          status
          subcontrolKindName
          source
          controlOriginName
          publicRepresentation
          category
          subcategory
          referenceFramework
          controlID
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`

export const GET_SUBCONTROL_BY_ID_MINIFIED = gql`
  query GetSubcontrolByIdMinified($subcontrolId: ID!) {
    subcontrol(id: $subcontrolId) {
      id
      refCode
      control {
        id
        standardID
      }
      category
      subcategory
      description
      referenceFramework
      title
    }
  }
`

export const GET_SUBCONTROLS_BY_REFCODE = gql`
  query GetSubcontrolsByRefCode($refCodeIn: [String!]) {
    subcontrols(where: { refCodeIn: $refCodeIn }) {
      edges {
        node {
          id
          refCode
          description
          status
          subcontrolKindName
          source
          controlOriginName
          publicRepresentation
          category
          subcategory
          referenceFramework
          systemOwned
          controlID
          control {
            standardID
          }
        }
      }
    }
  }
`

export const GET_SUBCONTROL_RELATED_CONTROLS = gql`
  query GetSubcontrolRelatedControls($subcontrolId: ID!) {
    subcontrol(id: $subcontrolId) {
      id
      relatedControls {
        id
        refCode
        title
        status
        referenceFramework
        isSubcontrol
        parentControlID
        mappedControlReferenceIDs
        category
        subcategory
        description
      }
    }
  }
`

export const GET_SUBCONTROL_COMMENTS = gql`
  query GetSubcontrolComments($subcontrolId: ID!) {
    subcontrol(id: $subcontrolId) {
      comments {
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

export const UPDATE_SUBCONTROL_COMMENT = gql`
  mutation UpdateSubcontrolComment($updateSubcontrolCommentId: ID!, $input: UpdateNoteInput!) {
    updateSubcontrolComment(id: $updateSubcontrolCommentId, input: $input) {
      subcontrol {
        id
      }
    }
  }
`

export const GET_EXISTING_SUBCONTROLS_FOR_ORGANIZATION = gql`
  query GetExistingSubcontrolsForOrganization($where: SubcontrolWhereInput) {
    subcontrols(where: $where) {
      edges {
        node {
          id
          refCode
          referenceFramework
          ownerID
          systemOwned
        }
      }
    }
  }
`

export const SUBCONTROL_DISCUSSION_FIELDS_FRAGMENT = gql`
  fragment SubcontrolDiscussionFields on Subcontrol {
    id
    refCode
    title
    __typename
    discussions {
      edges {
        node {
          id
          externalID
          createdAt
          isResolved
          comments {
            edges {
              node {
                updatedBy
                updatedAt
                text
                noteRef
                isEdited
                id
                displayID
                discussionID
                createdAt
                createdBy
              }
            }
          }
        }
      }
    }
  }
`

export const GET_SUBCONTROL_DISCUSSION_BY_ID = gql`
  ${SUBCONTROL_DISCUSSION_FIELDS_FRAGMENT}
  query GetSubcontrolDiscussionById($subcontrolId: ID!) {
    subcontrol(id: $subcontrolId) {
      ...SubcontrolDiscussionFields
    }
  }
`

export const INSERT_SUBCONTROL_PLATE_COMMENT = gql`
  mutation InsertSubcontrolPlateComment($updateSubcontrolId: ID!, $input: UpdateSubcontrolInput!) {
    updateSubcontrol(id: $updateSubcontrolId, input: $input) {
      subcontrol {
        discussions {
          edges {
            node {
              id
              externalID
              isResolved
              externalID
              comments {
                edges {
                  node {
                    text
                    isEdited
                    id
                    noteRef
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`

export const SUBCONTROL_SUGGESTION_CANDIDATE_FIELDS = gql`
  fragment SubcontrolSuggestionCandidateFields on Subcontrol {
    id
    refCode
    title
    description
    referenceFramework
    control {
      id
    }
  }
`

export const GET_SUBCONTROL_SUGGESTION_CANDIDATES = gql`
  ${SUBCONTROL_SUGGESTION_CANDIDATE_FIELDS}

  query GetSubcontrolSuggestionCandidates($where: SubcontrolWhereInput, $orderBy: [SubcontrolOrder!] = [{ field: ref_code, direction: ASC }], $first: Int, $after: Cursor) {
    subcontrols(where: $where, orderBy: $orderBy, first: $first, after: $after) {
      totalCount
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          ...SubcontrolSuggestionCandidateFields
        }
      }
    }
  }
`

export const LINKED_SUBCONTROL_FIELDS = gql`
  fragment LinkedSubcontrolFields on Subcontrol {
    id
    refCode
    title
    status
    referenceFramework
    control {
      id
      refCode
      title
      status
      referenceFramework
    }
  }
`
