import { gql } from 'graphql-request'

export const TASKS_WITH_FILTER = gql`
  query TasksWithFilter($where: TaskWhereInput, $orderBy: [TaskOrder!], $first: Int, $after: Cursor, $last: Int, $before: Cursor) {
    tasks(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      edges {
        node {
          id
          title
          status
          tags
          due
          displayID
          details
          updatedAt
          updatedBy
          createdAt
          createdBy
          taskKindName
          completed
          isSuggested
          isTemplate
          priority
          source
          sourceKey
          metadata
          assignerID
          assigner {
            displayName
            avatarRemoteURL
            avatarLocalFileID
          }
          assigneeID
          assignee {
            id
            displayName
            avatarRemoteURL
            avatarLocalFileID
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

export const CREATE_TASK = gql`
  mutation CreateTask($input: CreateTaskInput!) {
    createTask(input: $input) {
      task {
        id
      }
    }
  }
`

export const UPDATE_TASK = gql`
  mutation UpdateTask($updateTaskId: ID!, $input: UpdateTaskInput!) {
    updateTask(id: $updateTaskId, input: $input) {
      task {
        id
      }
    }
  }
`

export const DELETE_TASK = gql`
  mutation DeleteTask($deleteTaskId: ID!) {
    deleteTask(id: $deleteTaskId) {
      deletedID
    }
  }
`

export const TASK = gql`
  query Task($taskId: ID!) {
    task(id: $taskId) {
      tags
      assigneeID
      assignee {
        displayName
        avatarRemoteURL
        id
      }
      assigner {
        avatarRemoteURL
        displayName
        id
      }
      id
      taskKindName
      title
      status
      isTemplate
      tasks {
        id
        title
        displayID
        details
      }
      due
      displayID
      details
      comments {
        edges {
          node {
            id
            createdAt
            createdBy
            owner {
              avatarRemoteURL
              avatarLocalFileID
              displayName
            }
            text
          }
        }
      }
    }
  }
`

export const CREATE_CSV_BULK_TASK = gql`
  mutation CreateBulkCSVTask($input: Upload!) {
    createBulkCSVTask(input: $input) {
      tasks {
        id
      }
    }
  }
`

export const USER_TASKS = gql`
  query UserTasks($where: TaskWhereInput) {
    tasks(where: $where) {
      edges {
        node {
          id
          displayID
          title
          due
        }
      }
    }
  }
`

export const BULK_EDIT_TASK = gql`
  mutation UpdateBulkTask($ids: [ID!]!, $input: UpdateTaskInput!) {
    updateBulkTask(ids: $ids, input: $input) {
      updatedIDs
      notUpdatedIDs
      error
    }
  }
`

export const UPDATE_TASK_COMMENT = gql`
  mutation UpdateTaskComment($updateTaskCommentId: ID!, $input: UpdateNoteInput!) {
    updateTaskComment(id: $updateTaskCommentId, input: $input) {
      task {
        id
      }
    }
  }
`

export const BULK_DELETE_TASK = gql`
  mutation DeleteBulkTask($ids: [ID!]!) {
    deleteBulkTask(ids: $ids) {
      deletedIDs
      notDeletedIDs
      error
    }
  }
`

export const GET_OVERDUE_TASK_COUNT = gql`
  query GetOverdueTaskCount($now: DateTime!) {
    tasks(where: { statusNotIn: [COMPLETED, WONT_DO], dueLT: $now, isTemplate: false }) {
      totalCount
    }
  }
`

export const TASK_TEMPLATES = gql`
  query TaskTemplates($where: TaskWhereInput, $orderBy: [TaskOrder!], $first: Int) {
    tasks(where: $where, orderBy: $orderBy, first: $first) {
      totalCount
      edges {
        node {
          id
          title
          taskKindName
          tags
        }
      }
    }
  }
`

export const GET_TASK_ASSOCIATIONS = gql`
  query GetTaskAssociations(
    $taskId: ID!
    $withSubcontrols: Boolean!
    $withControls: Boolean!
    $withRisks: Boolean!
    $withPrograms: Boolean!
    $withProcedures: Boolean!
    $withInternalPolicies: Boolean!
    $withEvidence: Boolean!
    $withControlObjectives: Boolean!
    $withScans: Boolean!
    $withIdentityHolders: Boolean!
    $withFindings: Boolean!
    $withVulnerabilities: Boolean!
  ) {
    task(id: $taskId) {
      subcontrols @include(if: $withSubcontrols) {
        edges {
          node {
            id
            refCode
            controlID
            description
            displayID
            referenceFramework
          }
        }
      }
      controls @include(if: $withControls) {
        edges {
          node {
            id
            refCode
            description
            displayID
            referenceFramework
          }
        }
      }
      risks @include(if: $withRisks) {
        edges {
          node {
            id
            name
            details
            displayID
          }
        }
      }
      programs @include(if: $withPrograms) {
        edges {
          node {
            id
            displayID
            description
            name
          }
        }
      }
      procedures @include(if: $withProcedures) {
        edges {
          node {
            id
            displayID
            name
            summary
          }
        }
      }
      internalPolicies @include(if: $withInternalPolicies) {
        edges {
          node {
            id
            displayID
            name
            summary
          }
        }
      }
      evidence @include(if: $withEvidence) {
        edges {
          node {
            id
            displayID
            description
            name
          }
        }
      }
      groups {
        edges {
          node {
            id
            displayID
            description
            name
          }
        }
      }
      controlObjectives @include(if: $withControlObjectives) {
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
      }
      scans @include(if: $withScans) {
        edges {
          node {
            id
            target
          }
        }
      }
      identityHolders @include(if: $withIdentityHolders) {
        edges {
          node {
            id
            fullName
            displayID
          }
        }
      }
      findings @include(if: $withFindings) {
        edges {
          node {
            id
            displayName
            displayID
          }
        }
      }
      vulnerabilities @include(if: $withVulnerabilities) {
        edges {
          node {
            id
            displayName
            cveID
            externalID
            displayID
          }
        }
      }
    }
  }
`
