import { gql } from 'graphql-request'

export const GET_ALL_FINDINGS = gql`
  query FindingsWithFilter($where: FindingWhereInput, $orderBy: [FindingOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    findings(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      edges {
        node {
          assessmentID
          blocksProduction
          category
          categories
          createdAt
          createdBy
          description
          displayID
          displayName
          environmentID
          environmentName
          eventTime
          exploitability
          externalID
          externalOwnerID
          internalOwner
          internalOwnerUser {
            id
            displayName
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
          externalURI
          findingClass
          id
          impact
          metadata
          numericSeverity
          open
          priority
          production
          public
          rawPayload
          recommendation
          recommendedActions
          references
          remediationSLA
          reportedAt
          resourceName
          scopeID
          scopeName
          score
          securityLevel
          severity
          source
          sourceUpdatedAt
          state
          stepsToReproduce
          findingStatusName
          systemOwned
          targetDetails
          updatedAt
          updatedBy
          validated
          vector
          remediations(first: 1) {
            totalCount
            edges {
              node {
                id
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
    }
  }
`

export const FINDING = gql`
  query Finding($findingId: ID!) {
    finding(id: $findingId) {
      assignedTo
      assignedToUser {
        id
        displayName
      }
      assignedToGroup {
        id
        displayName
      }
      assignedToIdentityHolder {
        id
        fullName
        email
      }
      reviewedBy
      reviewedByUser {
        id
        displayName
      }
      reviewedByGroup {
        id
        displayName
      }
      reviewedByIdentityHolder {
        id
        fullName
        email
      }
      assessmentID
      blocksProduction
      category
      categories
      createdAt
      createdBy
      description
      displayID
      displayName
      environmentID
      environmentName
      eventTime
      exploitability
      externalID
      externalOwnerID
      internalOwner
      internalOwnerUser {
        id
        displayName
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
      externalURI
      findingClass
      id
      impact
      sourceDefinitionID
      numericSeverity
      open
      priority
      production
      public
      recommendation
      recommendedActions
      references
      remediationSLA
      reportedAt
      resourceName
      scopeID
      scopeName
      score
      securityLevel
      severity
      source
      sourceUpdatedAt
      state
      stepsToReproduce
      findingStatusName
      systemOwned
      targetDetails
      targets
      updatedAt
      updatedBy
      validated
      vector
      remediations(first: 1) {
        totalCount
        edges {
          node {
            id
          }
        }
      }
    }
  }
`

export const CREATE_FINDING = gql`
  mutation CreateFinding($input: CreateFindingInput!) {
    createFinding(input: $input) {
      finding {
        id
      }
    }
  }
`

export const UPDATE_FINDING = gql`
  mutation UpdateFinding($updateFindingId: ID!, $input: UpdateFindingInput!) {
    updateFinding(id: $updateFindingId, input: $input) {
      finding {
        id
      }
    }
  }
`

export const DELETE_FINDING = gql`
  mutation DeleteFinding($deleteFindingId: ID!) {
    deleteFinding(id: $deleteFindingId) {
      deletedID
    }
  }
`

export const CREATE_CSV_BULK_FINDING = gql`
  mutation CreateBulkCSVFinding($input: Upload!) {
    createBulkCSVFinding(input: $input) {
      findings {
        id
      }
    }
  }
`

export const CREATE_BULK_FINDING = gql`
  mutation CreateBulkFinding($input: [CreateFindingInput!]) {
    createBulkFinding(input: $input) {
      findings {
        id
      }
    }
  }
`

export const BULK_DELETE_FINDING = gql`
  mutation DeleteBulkFinding($ids: [ID!]!) {
    deleteBulkFinding(ids: $ids) {
      deletedIDs
      notDeletedIDs
      error
    }
  }
`

export const GET_FINDING_ASSOCIATIONS = gql`
  query GetFindingAssociations($findingId: ID!) {
    finding(id: $findingId) {
      displayName
      externalID
      id
      controls {
        edges {
          node {
            id
            refCode
            description
            displayID
          }
        }
        totalCount
      }
      controlMappings(first: 100) {
        edges {
          node {
            id
            controlID
          }
        }
        totalCount
      }
      subcontrols {
        edges {
          node {
            id
            refCode
            displayID
          }
        }
        totalCount
      }
      risks {
        edges {
          node {
            id
            name
            displayID
          }
        }
        totalCount
      }
      programs {
        edges {
          node {
            id
            name
            displayID
          }
        }
        totalCount
      }
      tasks {
        edges {
          node {
            id
            title
            displayID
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
      scans {
        edges {
          node {
            id
            target
          }
        }
        totalCount
      }
      remediations {
        edges {
          node {
            id
            title
            displayID
          }
        }
        totalCount
      }
      reviews {
        edges {
          node {
            id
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
      actionPlans {
        edges {
          node {
            id
            name
          }
        }
        totalCount
      }
    }
  }
`

export const BULK_EDIT_FINDING = gql`
  mutation UpdateBulkFinding($ids: [ID!]!, $input: UpdateFindingInput!) {
    updateBulkFinding(ids: $ids, input: $input) {
      updatedIDs
      notUpdatedIDs
      error
    }
  }
`

export const GET_FINDING_ASSOCIATIONS_TIMELINE = gql`
  query GetFindingAssociationsTimeline($findingId: ID!) {
    finding(id: $findingId) {
      controls {
        edges {
          node {
            id
            displayID
            refCode
            createdAt
          }
        }
      }
      subcontrols {
        edges {
          node {
            id
            displayID
            refCode
            createdAt
          }
        }
      }
      risks {
        edges {
          node {
            id
            name
            displayID
            createdAt
            createdBy
          }
        }
      }
      programs {
        edges {
          node {
            id
            name
            displayID
            createdAt
          }
        }
      }
      tasks {
        edges {
          node {
            id
            title
            displayID
            createdAt
          }
        }
      }
      assets {
        edges {
          node {
            id
            name
            displayName
            createdAt
          }
        }
      }
      scans {
        edges {
          node {
            id
            target
            createdAt
            createdBy
          }
        }
      }
      remediations {
        edges {
          node {
            id
            title
            displayID
            createdAt
          }
        }
      }
      reviews {
        edges {
          node {
            id
            title
            createdAt
          }
        }
      }
    }
  }
`

export const GET_FINDING_COMMENTS = gql`
  query GetFindingComments($findingId: ID!) {
    finding(id: $findingId) {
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

export const UPDATE_FINDING_COMMENT = gql`
  mutation UpdateFindingComment($updateFindingCommentId: ID!, $input: UpdateNoteInput!) {
    updateFindingComment(id: $updateFindingCommentId, input: $input) {
      finding {
        id
      }
    }
  }
`

export const GET_FINDING_REMEDIATION_WORK = gql`
  query GetFindingRemediationWork($findingId: ID!, $first: Int) {
    finding(id: $findingId) {
      id
      remediations(first: $first, orderBy: [{ field: created_at, direction: DESC }]) {
        totalCount
        edges {
          node {
            id
            displayID
            title
            status
            ownerReference
            dueAt
          }
        }
      }
      tasks(first: $first, orderBy: [{ field: created_at, direction: DESC }]) {
        totalCount
        edges {
          node {
            id
            displayID
            title
            status
            due
            assigneeID
            assignee {
              id
              displayName
            }
          }
        }
      }
      actionPlans(first: $first, orderBy: [{ field: created_at, direction: DESC }]) {
        totalCount
        edges {
          node {
            id
            name
            title
            status
            dueDate
            internalOwner
            internalOwnerUser {
              id
              displayName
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
        }
      }
    }
  }
`

export const GET_FINDING_HISTORY_EDGES = gql`
  query GetFindingHistoryEdges($findingId: ID!, $first: Int) {
    finding(id: $findingId) {
      id
      tasks(first: $first, orderBy: [{ field: created_at, direction: DESC }]) {
        totalCount
        edges {
          node {
            id
            displayID
            title
            createdAt
            createdBy
          }
        }
      }
      comments(first: $first, orderBy: [{ field: created_at, direction: DESC }]) {
        totalCount
        edges {
          node {
            id
            text
            createdAt
            createdBy
          }
        }
      }
      assets(first: $first, orderBy: [{ field: created_at, direction: DESC }]) {
        totalCount
        edges {
          node {
            id
            name
            displayName
            createdAt
            createdBy
          }
        }
      }
      remediations(first: $first, orderBy: [{ field: created_at, direction: DESC }]) {
        totalCount
        edges {
          node {
            id
            displayID
            title
            createdAt
            createdBy
          }
        }
      }
      reviews(first: $first, orderBy: [{ field: created_at, direction: DESC }]) {
        totalCount
        edges {
          node {
            id
            title
            createdAt
            createdBy
          }
        }
      }
    }
  }
`

export const GET_FINDING_ACTIVITY = gql`
  query FindingActivity($where: FindingWhereInput, $orderBy: [FindingOrder!], $first: Int) {
    findings(where: $where, orderBy: $orderBy, first: $first) {
      totalCount
      edges {
        node {
          id
          displayID
          displayName
          externalID
          source
          createdAt
        }
      }
    }
  }
`
