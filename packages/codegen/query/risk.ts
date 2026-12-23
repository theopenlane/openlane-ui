import { gql } from 'graphql-request'
import { LINKED_CONTROL_FIELDS } from './control'
import { LINKED_SUBCONTROL_FIELDS } from './subcontrol'

const RISK_FIELDS = gql`
  fragment RiskFields on Risk {
    id
    displayID
    name
    details
    detailsJSON
    tags
    riskCategoryName
    riskKindName
    score
    status
    businessCosts
    lastReviewedAt
    likelihood
    impact
    mitigatedAt
    mitigation
    nextReviewDueAt
    residualScore
    residualImpact
    residualLikelihood
    reviewFrequency
    environmentName
    scopeName
    reviewRequired
    dueDate
    riskDecision
    stakeholderName
    stakeholderUser {
      id
      displayName
    }
    stakeholderGroup {
      id
      displayName
    }
    stakeholderIdentityHolder {
      id
      fullName
      email
    }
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
    createdAt
    createdBy
    updatedAt
    updatedBy
  }
`

const RISK_TABLE_FIELDS = gql`
  fragment RiskTableFields on Risk {
    id
    displayID
    name
    riskCategoryName
    riskKindName
    score
    status
    businessCosts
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
    details
    impact
    lastReviewedAt
    likelihood
    mitigation
    mitigatedAt
    updatedAt
    updatedBy
    createdAt
    createdBy
    nextReviewDueAt
    residualScore
    residualImpact
    residualLikelihood
    reviewFrequency
    reviewRequired
    riskDecision
    environmentName
    scopeName
    stakeholderName
    stakeholderUser {
      id
      displayName
    }
    stakeholderGroup {
      id
      displayName
    }
    stakeholderIdentityHolder {
      id
      fullName
      email
    }
    controls(orderBy: [{ field: ref_code, direction: ASC }]) @include(if: $includeLinkedControls) {
      edges {
        node {
          id
          refCode
          referenceFramework
        }
      }
    }
    subcontrols(orderBy: [{ field: ref_code, direction: ASC }]) @include(if: $includeLinkedControls) {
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

export const GET_RISK_BY_ID = gql`
  query GetRiskByID($riskId: ID!) {
    risk(id: $riskId) {
      ...RiskFields
    }
  }
  ${RISK_FIELDS}
`

export const GET_ALL_RISKS = gql`
  query GetAllRisks($where: RiskWhereInput, $orderBy: [RiskOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor, $includeLinkedControls: Boolean = false) {
    risks(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      pageInfo {
        endCursor
        startCursor
        hasPreviousPage
        hasNextPage
      }
      totalCount
      edges {
        node {
          ...RiskTableFields
        }
      }
    }
  }

  ${RISK_TABLE_FIELDS}
`

export const GET_RISK_SCORING_MATRIX = gql`
  query GetRiskScoringMatrix {
    riskScoringMatrix
  }
`

export const GET_RISK_SCORED_VENDORS = gql`
  query GetRiskScoredVendors($riskId: ID!, $where: EntityWhereInput, $first: Int) {
    risk(id: $riskId) {
      id
      entities(where: $where, first: $first) {
        totalCount
        edges {
          node {
            id
            name
            displayName
            riskScore
            riskRating
          }
        }
      }
    }
  }
`

export const UPDATE_RISK = gql`
  mutation UpdateRisk($updateRiskId: ID!, $input: UpdateRiskInput!) {
    updateRisk(id: $updateRiskId, input: $input) {
      risk {
        id
      }
    }
  }
`
export const BULK_EDIT_RISK = gql`
  mutation UpdateBulkRisk($ids: [ID!]!, $input: UpdateRiskInput!) {
    updateBulkRisk(ids: $ids, input: $input) {
      updatedIDs
      notUpdatedIDs
      error
    }
  }
`

export const CREATE_CSV_BULK_RISK = gql`
  mutation CreateBulkCSVRisk($input: Upload!) {
    createBulkCSVRisk(input: $input) {
      risks {
        id
      }
    }
  }
`

export const DELETE_RISK = gql`
  mutation DeleteRisk($deleteRiskId: ID!) {
    deleteRisk(id: $deleteRiskId) {
      deletedID
    }
  }
`

export const CREATE_RISK = gql`
  mutation CreateRisk($input: CreateRiskInput!) {
    createRisk(input: $input) {
      risk {
        id
      }
    }
  }
`

export const BULK_DELETE_RISK = gql`
  mutation DeleteBulkRisk($ids: [ID!]!) {
    deleteBulkRisk(ids: $ids) {
      deletedIDs
      notDeletedIDs
      error
    }
  }
`

export const GET_RISK_OPEN_AND_IDENTIFIED_COUNT = gql`
  query GetOpenRiskCount {
    risks(where: { statusIn: [OPEN, IDENTIFIED] }) {
      totalCount
    }
  }
`

export const RISK_DISCUSSION_FIELDS_FRAGMENT = gql`
  fragment RiskDiscussionFields on Risk {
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

export const GET_RISK_DISCUSSION_BY_ID = gql`
  ${RISK_DISCUSSION_FIELDS_FRAGMENT}
  query GetRiskDiscussionById($riskId: ID!) {
    risk(id: $riskId) {
      ...RiskDiscussionFields
    }
  }
`

export const INSERT_RISK_COMMENT = gql`
  mutation InsertRiskComment($updateRiskId: ID!, $input: UpdateRiskInput!) {
    updateRisk(id: $updateRiskId, input: $input) {
      risk {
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
export const GET_RISK_COMMENTS = gql`
  query GetRiskComments($riskId: ID!) {
    risk(id: $riskId) {
      id
      comments(first: 100, where: { discussionIDIsNil: true }, orderBy: [{ field: created_at, direction: DESC }]) {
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

export const UPDATE_RISK_COMMENT = gql`
  mutation UpdateRiskComment($updateRiskCommentId: ID!, $input: UpdateNoteInput!) {
    updateRiskComment(id: $updateRiskCommentId, input: $input) {
      risk {
        id
      }
    }
  }
`

export const GET_RISK_ASSOCIATIONS_TIMELINE = gql`
  query GetRiskAssociationsTimeline($riskId: ID!) {
    risk(id: $riskId) {
      procedures {
        edges {
          node {
            id
            name
            displayID
            createdAt
          }
        }
      }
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
      tasks(where: { isTemplate: false }) {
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
      reviews {
        edges {
          node {
            id
            title
            createdAt
            createdBy
          }
        }
      }
      actionPlans {
        edges {
          node {
            id
            name
            createdAt
            createdBy
          }
        }
      }
    }
  }
`

export const GET_RISK_ASSOCIATIONS = gql`
  query GetRiskAssociations($riskId: ID!) {
    risk(id: $riskId) {
      id
      name
      controls {
        totalCount
        edges {
          node {
            id
            displayID
            refCode
          }
        }
      }
      subcontrols {
        totalCount
        edges {
          node {
            id
            displayID
            refCode
            controlId: controlID
          }
        }
      }
      programs {
        totalCount
        edges {
          node {
            id
            displayID
            name
            description
          }
        }
      }
      tasks(where: { isTemplate: false }) {
        totalCount
        edges {
          node {
            id
            displayID
            title
            details
          }
        }
      }
      internalPolicies {
        totalCount
        edges {
          node {
            id
            displayID
            name
          }
        }
      }
      procedures {
        edges {
          node {
            id
            name
            displayID
            createdAt
          }
        }
        totalCount
      }
      assets {
        totalCount
        edges {
          node {
            id
            name
            displayName
          }
        }
      }
      entities {
        totalCount
        edges {
          node {
            id
            name
            displayName
          }
        }
      }
      scans {
        totalCount
        edges {
          node {
            id
            target
          }
        }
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
      actionPlans {
        edges {
          node {
            id
            name
            status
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

export const GET_RISK_ACTIVITY = gql`
  query RiskActivity($where: RiskWhereInput, $orderBy: [RiskOrder!], $first: Int) {
    risks(where: $where, orderBy: $orderBy, first: $first) {
      totalCount
      edges {
        node {
          id
          displayID
          name
          createdAt
        }
      }
    }
  }
`

export const GET_RISK_LINKED_CONTROLS = gql`
  ${LINKED_CONTROL_FIELDS}
  ${LINKED_SUBCONTROL_FIELDS}

  query GetRiskLinkedControls($riskId: ID!, $controlWhere: ControlWhereInput, $subcontrolWhere: SubcontrolWhereInput) {
    risk(id: $riskId) {
      id
      controls(where: $controlWhere, orderBy: [{ field: ref_code, direction: ASC }]) {
        totalCount
        edges {
          node {
            ...LinkedControlFields
          }
        }
      }
      subcontrols(where: $subcontrolWhere, orderBy: [{ field: ref_code, direction: ASC }]) {
        totalCount
        edges {
          node {
            ...LinkedSubcontrolFields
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
