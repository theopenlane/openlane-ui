import { gql } from 'graphql-request'

export const CREATE_INTERNAL_POLICY = gql`
  mutation CreateInternalPolicy($input: CreateInternalPolicyInput!) {
    createInternalPolicy(input: $input) {
      internalPolicy {
        id
        name
        internalPolicyKindName
        details
      }
    }
  }
`

export const UPDATE_INTERNAL_POLICY = gql`
  mutation UpdateInternalPolicy($updateInternalPolicyId: ID!, $input: UpdateInternalPolicyInput!, $internalPolicyFile: Upload, $internalPolicyFileMetadata: FileMetadataInput) {
    updateInternalPolicy(id: $updateInternalPolicyId, input: $input, internalPolicyFile: $internalPolicyFile, internalPolicyFileMetadata: $internalPolicyFileMetadata) {
      internalPolicy {
        id
        name
        internalPolicyKindName
        details
        revision
        managementMode
        file {
          id
          presignedURL
          providedFileName
          providedFileExtension
          detectedMimeType
        }
      }
    }
  }
`

export const DELETE_INTERNAL_POLICY = gql`
  mutation DeleteInternalPolicy($deleteInternalPolicyId: ID!) {
    deleteInternalPolicy(id: $deleteInternalPolicyId) {
      deletedID
    }
  }
`

export const GET_INTERNAL_POLICY_NAMES = gql`
  query GetInternalPolicyNames($first: Int, $after: Cursor) {
    internalPolicies(first: $first, after: $after) {
      totalCount
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          id
          name
          summary
        }
      }
    }
  }
`

export const GET_INTERNAL_POLICIES_LIST = gql`
  query GetInternalPoliciesList($orderBy: [InternalPolicyOrder!], $where: InternalPolicyWhereInput, $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    internalPolicies(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      edges {
        node {
          id
          name
          updatedAt
          updatedBy
          createdAt
          createdBy
          summary
          managementMode
          approvalRequired
          approver {
            displayName
            gravatarLogoURL
            logoURL
            avatarFile {
              base64
            }
          }
          delegate {
            displayName
            gravatarLogoURL
            logoURL
            avatarFile {
              base64
            }
          }
          internalPolicyKindName
          reviewDue
          reviewFrequency
          revision
          status
          tags
          controls {
            edges {
              node {
                id
                refCode
              }
            }
          }
          procedures {
            edges {
              node {
                id
                name
              }
            }
          }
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

export const SEARCH_INTERNAL_POLICY_DOCUMENTS = gql`
  query SearchInternalPolicyDocuments($where: InternalPolicyWhereInput, $first: Int) {
    internalPolicies(where: $where, first: $first, orderBy: [{ field: name, direction: ASC }]) {
      totalCount
      edges {
        node {
          id
          name
          revision
          managementMode
          file {
            id
            providedFileName
            providedFileSize
            detectedMimeType
          }
        }
      }
    }
  }
`

export const GET_ALL_INTERNAL_POLICIES = gql`
  query GetAllInternalPolicies($where: InternalPolicyWhereInput, $orderBy: [InternalPolicyOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    internalPolicies(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      edges {
        node {
          id
          name
          summary
          displayID
          status
          updatedAt
          approver {
            id
            displayName
          }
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

export const INTERNAL_POLICY_BY_ID = gql`
  fragment InternalPolicyByID on InternalPolicy {
    id
    name
    details
    createdAt
    createdBy
    updatedAt
    updatedBy
    tags
    revision
    status
    managementMode
    displayID
    details
    reviewDue
    reviewFrequency
    approvalRequired
    summary
    detailsJSON
    internalPolicyKindName
    liveExternalContents
    url
    externalFileID
    sourceDefinitionID
    file {
      id
      presignedURL
      providedFileName
      providedFileExtension
      detectedMimeType
    }
    approver {
      id
      displayName
      gravatarLogoURL
      logoURL
      avatarFile {
        base64
      }
    }
    delegate {
      id
      displayName
      gravatarLogoURL
      logoURL
      avatarFile {
        base64
      }
    }
  }
`

export const GET_INTERNAL_POLICY_BY_ID_MINIFIED = gql`
  query GetInternalPolicyByIdMinified($internalPolicyId: ID!) {
    internalPolicy(id: $internalPolicyId) {
      id
      name
    }
  }
`

export const GET_INTERNAL_POLICY_DETAILS_BY_ID = gql`
  query GetInternalPolicyDetailsById($internalPolicyId: ID!) {
    internalPolicy(id: $internalPolicyId) {
      ...InternalPolicyByID
    }
  }
  ${INTERNAL_POLICY_BY_ID}
`

export const GET_INTERNAL_POLICY_ASSOCIATIONS_BY_ID = gql`
  query GetInternalPolicyAssociationsById($internalPolicyId: ID!) {
    internalPolicy(id: $internalPolicyId) {
      id
      name
      procedures {
        edges {
          node {
            id
            name
            displayID
            summary
            procedureKindName
            status
            approver {
              id
              displayName
              gravatarLogoURL
              logoURL
              avatarFile {
                base64
              }
            }
            details
            detailsJSON
          }
        }
        totalCount
      }
      controls {
        edges {
          node {
            id
            displayID
            refCode
            description
          }
        }
        totalCount
      }
      subcontrols {
        edges {
          node {
            id
            displayID
            refCode
            description
            controlId: controlID
          }
        }
        totalCount
      }
      programs {
        edges {
          node {
            id
            displayID
            name
            description
          }
        }
        totalCount
      }
      tasks {
        edges {
          node {
            id
            displayID
            title
            details
          }
        }
        totalCount
      }
      controlObjectives {
        edges {
          node {
            id
            displayID
            name
            desiredOutcome
            controls {
              edges {
                node {
                  id
                }
              }
            }
          }
        }
        totalCount
      }
      risks {
        edges {
          node {
            id
            displayID
            name
          }
        }
        totalCount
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
    }
  }
`

export const CREATE_CSV_BULK_INTERNAL_POLICY = gql`
  mutation CreateBulkCSVInternalPolicy($input: Upload!) {
    createBulkCSVInternalPolicy(input: $input) {
      internalPolicies {
        id
      }
    }
  }
`

export const BULK_EDIT_INTERNAL_POLICY = gql`
  mutation UpdateBulkInternalPolicy($ids: [ID!]!, $input: UpdateInternalPolicyInput!) {
    updateBulkInternalPolicy(ids: $ids, input: $input) {
      updatedIDs
      notUpdatedIDs
      error
    }
  }
`

export const CREATE_UPLOAD_POLICY = gql`
  mutation CreateUploadInternalPolicy($internalPolicyFile: Upload!, $managementMode: InternalPolicyDocumentManagementMode) {
    createUploadInternalPolicy(internalPolicyFile: $internalPolicyFile, managementMode: $managementMode) {
      internalPolicy {
        fileID
        id
        managementMode
      }
    }
  }
`

export const GET_INTERNAL_POLICIES_DASHBOARD = gql`
  query GetInternalPoliciesDashboard($where: InternalPolicyWhereInput) {
    internalPolicies(where: $where, orderBy: [{ field: updated_at, direction: DESC }]) {
      edges {
        node {
          id
          name
          internalPolicyKindName
          status
          createdAt
          updatedAt
          createdBy
          updatedBy
        }
      }
    }
  }
`
export const GET_POLICY_SUGGESTED_ACTIONS = gql`
  query PolicySuggestedActions($currentUserIdID: ID!, $currentUserIdString: String!, $sevenDaysAgo: Time!, $commentsSince: Time!) {
    needsMyApproval: internalPolicies(where: { approvalRequired: true, status: NEEDS_APPROVAL, hasApproverWith: [{ hasUsersWith: { id: $currentUserIdID } }] }) {
      edges {
        node {
          id
          name
          status
          updatedAt
        }
      }
      totalCount
    }

    missingApprover: internalPolicies(where: { approvalRequired: true, hasApprover: false, or: { updatedBy: $currentUserIdString, createdBy: $currentUserIdString } }) {
      edges {
        node {
          id
          name
          status
          updatedAt
        }
      }
      totalCount
    }

    stillDraftAfterWeek: internalPolicies(where: { approvalRequired: true, status: DRAFT, updatedBy: $currentUserIdString, updatedAtLT: $sevenDaysAgo }) {
      edges {
        node {
          id
          name
          status
          updatedAt
        }
      }
      totalCount
    }

    recentComments: internalPolicies(
      where: {
        or: { updatedBy: $currentUserIdString, createdBy: $currentUserIdString, hasApproverWith: [{ hasUsersWith: { id: $currentUserIdID } }] }
        and: { hasCommentsWith: [{ createdAtGT: $commentsSince, createdByNEQ: $currentUserIdString }], not: { hasCommentsWith: [{ createdAtGT: $commentsSince, createdBy: $currentUserIdString }] } }
      }
    ) {
      edges {
        node {
          id
          name
          status
          updatedAt
        }
      }
      totalCount
    }
  }
`

export const BULK_DELETE_POLICY = gql`
  mutation DeleteBulkInternalPolicy($ids: [ID!]!) {
    deleteBulkInternalPolicy(ids: $ids) {
      deletedIDs
      notDeletedIDs
      error
    }
  }
`

export const POLICY_DISCUSSION_FIELDS_FRAGMENT = gql`
  fragment PolicyDiscussionFields on InternalPolicy {
    id
    name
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

export const GET_POLICY_DISCUSSION_BY_ID = gql`
  ${POLICY_DISCUSSION_FIELDS_FRAGMENT}
  query GetPolicyDiscussionById($policyId: ID!) {
    internalPolicy(id: $policyId) {
      ...PolicyDiscussionFields
    }
  }
`

export const INSERT_POLICY_COMMENT = gql`
  mutation InsertInternalPolicyComment($updateInternalPolicyId: ID!, $input: UpdateInternalPolicyInput!) {
    updateInternalPolicy(id: $updateInternalPolicyId, input: $input) {
      internalPolicy {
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

export const UPDATE_POLICY_COMMENT = gql`
  mutation UpdatePolicyComment($updateInternalPolicyCommentId: ID!, $input: UpdateNoteInput!, $noteFiles: [Upload!]) {
    updateInternalPolicyComment(id: $updateInternalPolicyCommentId, input: $input, noteFiles: $noteFiles) {
      internalPolicy {
        id
      }
    }
  }
`

export const GET_POLICY_COMMENTS_BY_ID = gql`
  query GetPolicyCommentsById($policyId: ID!) {
    internalPolicy(id: $policyId) {
      id
      comments(first: 100, where: { discussionIDIsNil: true }, orderBy: [{ field: created_at, direction: DESC }]) {
        totalCount
        edges {
          node {
            id
            createdAt
            createdBy
            text
            files {
              edges {
                node {
                  id
                  providedFileName
                  providedFileExtension
                  providedFileSize
                  detectedMimeType
                  presignedURL
                }
              }
            }
          }
        }
      }
    }
  }
`

export const GET_POLICY_COMMENT_COUNT = gql`
  query GetPolicyCommentCount($policyId: ID!) {
    internalPolicy(id: $policyId) {
      id
      comments(where: { discussionIDIsNil: true }) {
        totalCount
      }
    }
  }
`

export const ADD_POLICY_COMMENT = gql`
  mutation AddPolicyComment($updateInternalPolicyId: ID!, $input: UpdateInternalPolicyInput!, $commenterId: String, $withCommentId: Boolean!) {
    updateInternalPolicy(id: $updateInternalPolicyId, input: $input) {
      internalPolicy {
        id
        comments(first: 1, where: { discussionIDIsNil: true, createdBy: $commenterId }, orderBy: [{ field: created_at, direction: DESC }]) @include(if: $withCommentId) {
          edges {
            node {
              id
            }
          }
        }
      }
    }
  }
`

export const GET_INTERNAL_POLICY_ACTIVITY = gql`
  query InternalPolicyActivity($where: InternalPolicyWhereInput, $orderBy: [InternalPolicyOrder!], $first: Int) {
    internalPolicies(where: $where, orderBy: $orderBy, first: $first) {
      totalCount
      edges {
        node {
          id
          name
          createdAt
        }
      }
    }
  }
`
