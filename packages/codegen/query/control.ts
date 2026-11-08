import { gql } from 'graphql-request'

export const CONTROL_LIST_FIELDS_FRAGMENT = gql`
  fragment ControlListFields on Control {
    id
    refCode
    referenceFramework
    description @include(if: $includeDescription)
    status @include(if: $includeStatus)
    category @include(if: $includeCategory)
    subcategory @include(if: $includeSubcategory)
    referenceID @include(if: $includeReferenceID)
    auditorReferenceID @include(if: $includeAuditorReferenceID)
    source @include(if: $includeSource)
    controlOriginName @include(if: $includeControlOriginName)
    controlKindName @include(if: $includeControlKindName)
    title @include(if: $includeTitle)
    updatedAt @include(if: $includeUpdatedAt)
    updatedBy @include(if: $includeUpdatedBy)
    createdAt @include(if: $includeCreatedAt)
    createdBy @include(if: $includeCreatedBy)
    controlOwner @include(if: $includeControlOwner) {
      id
      displayName
      logoURL
      gravatarLogoURL
      avatarLocalFileID
    }
    subcontrols @include(if: $includeSubcontrols) {
      totalCount
      edges {
        node {
          id
          refCode
        }
      }
    }
    delegate @include(if: $includeDelegate) {
      displayName
      logoURL
      gravatarLogoURL
      avatarLocalFileID
    }
    responsibleParty @include(if: $includeResponsibleParty) {
      id
      displayName
      name
      logoFileID
    }
    controlImplementations @include(if: $includeControlImplementations) {
      edges {
        node {
          details
        }
      }
    }
    comments @include(if: $includeComments) {
      totalCount
    }
    controlObjectives @include(if: $includeControlObjectives) {
      edges {
        node {
          desiredOutcome
        }
      }
    }
    tasks @include(if: $includeTasks) {
      edges {
        node {
          id
          title
        }
      }
      totalCount
    }
    internalPolicies @include(if: $includeInternalPolicies) {
      edges {
        node {
          id
          name
        }
      }
      totalCount
    }
    procedures @include(if: $includeProcedures) {
      edges {
        node {
          id
          name
        }
      }
      totalCount
    }
    programs @include(if: $includePrograms) {
      totalCount
      edges {
        node {
          id
          name
        }
      }
    }
    risks @include(if: $includeRisks) {
      edges {
        node {
          id
          name
        }
      }
      totalCount
    }
  }
`

export const CONTROL_LIST_STANDARDS_FIELDS_FRAGMENT = gql`
  fragment ControlListStandardFields on Control {
    id
    refCode
    title
    description
    status
    category
    subcategory
    mappedCategories
    tags
    referenceFramework
    subcontrols {
      totalCount
    }
    controlObjectives {
      edges {
        node {
          desiredOutcome
        }
      }
    }
    controlImplementations {
      edges {
        node {
          details
        }
      }
    }
    relatedControls @include(if: $includeRelatedControls) {
      id
      status
    }
    trustCenterVisibility
  }
`

export const CONTROL_DETAILS_FIELDS_FRAGMENT = gql`
  fragment ControlDetailsFields on Control {
    id
    createdAt
    createdBy
    updatedAt
    updatedBy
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
    controlKindName
    publicRepresentation
    auditorReferenceID
    referenceID
    referenceFramework
    title
    __typename
    delegate {
      id
      displayName
      logoURL
      gravatarLogoURL
      avatarLocalFileID
    }
    controlOwner {
      id
      displayName
      logoURL
      gravatarLogoURL
      avatarLocalFileID
    }
    responsibleParty {
      id
      displayName
      name
      logoFileID
    }
    externalUUID
    aliases
  }
`

export const GET_ALL_CONTROLS = gql`
  ${CONTROL_LIST_FIELDS_FRAGMENT}
  query GetAllControls(
    $where: ControlWhereInput
    $orderBy: [ControlOrder!]
    $first: Int
    $after: Cursor
    $last: Int
    $before: Cursor
    $includeDescription: Boolean = false
    $includeStatus: Boolean = false
    $includeCategory: Boolean = false
    $includeSubcategory: Boolean = false
    $includeReferenceID: Boolean = false
    $includeAuditorReferenceID: Boolean = false
    $includeSource: Boolean = false
    $includeControlOriginName: Boolean = false
    $includeControlKindName: Boolean = false
    $includeTitle: Boolean = false
    $includeCreatedAt: Boolean = false
    $includeCreatedBy: Boolean = false
    $includeUpdatedAt: Boolean = false
    $includeUpdatedBy: Boolean = false
    $includeControlOwner: Boolean = false
    $includeSubcontrols: Boolean = false
    $includeDelegate: Boolean = false
    $includeResponsibleParty: Boolean = false
    $includeControlImplementations: Boolean = false
    $includeComments: Boolean = false
    $includeControlObjectives: Boolean = false
    $includeTasks: Boolean = false
    $includeInternalPolicies: Boolean = false
    $includeProcedures: Boolean = false
    $includePrograms: Boolean = false
    $includeRisks: Boolean = false
  ) {
    controls(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      edges {
        node {
          __typename
          ...ControlListFields
        }
        cursor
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

export const GET_CONTROL_BY_ID = gql`
  ${CONTROL_DETAILS_FIELDS_FRAGMENT}
  query GetControlById($controlId: ID!) {
    control(id: $controlId) {
      ...ControlDetailsFields
    }
  }
`

export const GET_CONTROL_SUBCONTROLS = gql`
  query GetControlSubcontrols($controlId: ID!) {
    control(id: $controlId) {
      id
      subcontrols(orderBy: [{ field: ref_code, direction: ASC }]) {
        totalCount
        edges {
          node {
            __typename
            id
            refCode
            displayID
            description
          }
        }
      }
    }
  }
`

export const GET_CONTROL_UPLOADED_EVIDENCE = gql`
  query GetControlUploadedEvidence($controlId: ID!) {
    control(id: $controlId) {
      id
      evidence {
        edges {
          node {
            id
            displayID
            name
            creationDate
            description
            files {
              edges {
                node {
                  id
                  providedFileName
                  downloadURL
                }
              }
            }
          }
        }
      }
    }
  }
`

export const GET_CONTROL_ASSOCIATIONS_BY_ID = gql`
  query GetControlAssociationsById($controlId: ID!) {
    control(id: $controlId) {
      id
      refCode
      internalPolicies {
        edges {
          node {
            id
            name
            displayID
            summary
            approver {
              gravatarLogoURL
              logoURL
              displayName
              avatarLocalFileID
            }
          }
        }
        totalCount
      }

      procedures {
        edges {
          node {
            id
            name
            displayID
            summary
            approver {
              gravatarLogoURL
              logoURL
              displayName
              avatarLocalFileID
            }
          }
        }
        totalCount
      }

      tasks(where: { isTemplate: false }) {
        edges {
          node {
            id
            title
            displayID
            details
            assignee {
              displayName
              avatarLocalFileID
              avatarRemoteURL
            }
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
            status
            description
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
            details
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
      campaigns {
        edges {
          node {
            id
            name
            displayID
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
      controlMappings(first: 100) {
        edges {
          node {
            id
            findingID
          }
        }
        totalCount
      }
    }
  }
`

export const GET_CONTROL_EVIDENCE_ASSOCIATIONS = gql`
  query GetControlEvidenceAssociations($controlId: ID!) {
    control(id: $controlId) {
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

export const UPDATE_CONTROL = gql`
  mutation UpdateControl($updateControlId: ID!, $input: UpdateControlInput!) {
    updateControl(id: $updateControlId, input: $input) {
      control {
        id
      }
    }
  }
`

export const GET_CONTROL_COUNTS_BY_STATUS = gql`
  query GetControlCountsByStatus($programId: ID!) {
    created: controls(where: { statusIn: [DRAFT, PREPARING, NOT_IMPLEMENTED], hasProgramsWith: [{ id: $programId }] }) {
      totalCount
    }
    needsApproval: controls(where: { status: NEEDS_APPROVAL, hasProgramsWith: [{ id: $programId }] }) {
      totalCount
    }
    changesRequested: controls(where: { status: CHANGES_REQUESTED, hasProgramsWith: [{ id: $programId }] }) {
      totalCount
    }
    approved: controls(where: { status: APPROVED, hasProgramsWith: [{ id: $programId }] }) {
      totalCount
    }
  }
`

export const GET_CONTROL_NOT_IMPLEMENTED_COUNT = gql`
  query GetNotImplementedControlCount {
    controls(where: { status: NOT_IMPLEMENTED, systemOwned: false, isTrustCenterControl: false }) {
      totalCount
    }
  }
`

export const CREATE_CSV_BULK_CONTROL = gql`
  mutation CreateBulkCSVControl($input: Upload!) {
    createBulkCSVControl(input: $input) {
      controls {
        id
      }
    }
  }
`

export const UPDATE_CSV_BULK_CONTROL = gql`
  mutation UpdateBulkCSVControl($input: Upload!) {
    updateBulkCSVControl(input: $input) {
      updatedIDs
      notUpdatedIDs
      error
    }
  }
`

export const CREATE_CSV_BULK_MAPPED_CONTROL = gql`
  mutation CreateBulkCSVMappedControl($input: Upload!) {
    createBulkCSVMappedControl(input: $input) {
      mappedControls {
        id
      }
    }
  }
`

export const CLONE_CSV_BULK_CONTROL = gql`
  mutation CloneBulkCSVControl($input: Upload!) {
    cloneBulkCSVControl(input: $input) {
      controls {
        id
      }
    }
  }
`

export const DELETE_CONTROL = gql`
  mutation DeleteControl($deleteControlId: ID!) {
    deleteControl(id: $deleteControlId) {
      deletedID
    }
  }
`

export const CREATE_CONTROL = gql`
  mutation CreateControl($input: CreateControlInput!) {
    createControl(input: $input) {
      control {
        id
      }
    }
  }
`

export const GET_CONTROL_SELECT_OPTIONS = gql`
  query GetControlSelectOptions($where: ControlWhereInput, $first: Int = 10) {
    controls(where: $where, first: $first) {
      edges {
        node {
          id
          refCode
          category
          subcategory
          referenceFramework
        }
      }
    }
  }
`

export const GET_CONTROL_GROUP_KEYS = gql`
  query GetControlGroupKeys($field: ControlGroupByField!, $where: ControlWhereInput, $first: Int, $after: Cursor) {
    controlsGroupBy(field: $field, where: $where, orderBy: { field: KEY, direction: ASC }, first: $first, after: $after) {
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          key
        }
      }
    }
  }
`

export const GET_SUBCONTROL_GROUP_KEYS = gql`
  query GetSubcontrolGroupKeys($field: SubcontrolGroupByField!, $where: SubcontrolWhereInput, $first: Int, $after: Cursor) {
    subcontrolsGroupBy(field: $field, where: $where, orderBy: { field: KEY, direction: ASC }, first: $first, after: $after) {
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          key
        }
      }
    }
  }
`

export const GET_CONTROLS_PAGINATED = gql`
  query GetControlsPaginated($where: ControlWhereInput, $after: Cursor) {
    controls(where: $where, after: $after) {
      totalCount
      edges {
        node {
          __typename
          id
          refCode
          title
          description
          category
          subcategory
          referenceFramework
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`

export const GET_AUDITOR_DASHBOARD_CONTROLS = gql`
  query GetAuditorDashboardControls(
    $where: ControlWhereInput
    $programId: ID!
    $orderBy: [ControlOrder!]
    $first: Int
    $after: Cursor
    $last: Int
    $before: Cursor
    $includeRelatedControls: Boolean = false
  ) {
    controls(where: $where, orderBy: $orderBy, first: $first, after: $after, last: $last, before: $before) {
      totalCount
      edges {
        node {
          id
          refCode
          title
          controlOwner {
            displayName
            gravatarLogoURL
            logoURL
            avatarLocalFileID
          }
          internalPolicies {
            totalCount
            edges {
              node {
                id
                name
              }
            }
          }
          evidence(where: { hasProgramsWith: [{ id: $programId }] }) {
            totalCount
            edges {
              node {
                id
                name
                status
              }
            }
          }
          reviews(where: { hasProgramsWith: [{ id: $programId }] }) {
            edges {
              node {
                id
                status
                reviewedAt
              }
            }
          }
          relatedControls @include(if: $includeRelatedControls) {
            id
            refCode
            referenceFramework
            status
            isSubcontrol
            parentControlID
          }
        }
      }
      pageInfo {
        startCursor
        endCursor
        hasNextPage
        hasPreviousPage
      }
    }
  }
`

export const GET_CONTROL_BY_ID_MINIFIED = gql`
  query GetControlByIdMinified($controlId: ID!) {
    control(id: $controlId) {
      id
      refCode
      standardID
      category
      subcategory
      description
      referenceFramework
      title
    }
  }
`

export const GET_CONTROLS_PAGINATED_WITH_LIST_FIELDS = gql`
  ${CONTROL_LIST_STANDARDS_FIELDS_FRAGMENT}
  query GetControlsPaginatedWithListFields($where: ControlWhereInput, $after: Cursor, $includeRelatedControls: Boolean = false) {
    controls(where: $where, after: $after) {
      totalCount
      edges {
        node {
          ...ControlListStandardFields
        }
        cursor
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`

export const CONTROL_REPORT_FIELDS_FRAGMENT = gql`
  fragment ControlReportFields on ControlReport {
    id
    refCode
    title
    description
    status
    category
    subcategory
    referenceFramework
    controlOwner {
      displayName
      gravatarLogoURL
      avatarLocalFileID
    }
    relatedControls {
      id
      refCode
      status
      referenceFramework
      isSubcontrol
    }
    linkedPolicies {
      totalCount
      internalPolicies {
        id
        name
        status
      }
    }
    evidenceStatus {
      totalCount
      worstStatus
      approvedCount
      countByStatus {
        status
        totalCount
      }
    }
  }
`

export const CONTROL_REPORTS_BY_CATEGORY = gql`
  ${CONTROL_REPORT_FIELDS_FRAGMENT}
  query ControlReportsByCategory($where: ControlWhereInput) {
    controlReportsByCategory(where: $where) {
      category
      totalCount
      controls {
        ...ControlReportFields
        subcontrols {
          ...ControlReportFields
        }
      }
    }
  }
`

export const CONTROL_REPORTS = gql`
  ${CONTROL_REPORT_FIELDS_FRAGMENT}
  query ControlReports($where: ControlWhereInput, $orderBy: [ControlReportOrder!], $first: Int, $after: Cursor) {
    controlReports(where: $where, orderBy: $orderBy, first: $first, after: $after) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          ...ControlReportFields
          subcontrols {
            ...ControlReportFields
          }
        }
      }
    }
  }
`

export const BULK_EDIT_CONTROL = gql`
  mutation UpdateBulkControl($ids: [ID!]!, $input: UpdateControlInput!) {
    updateBulkControl(ids: $ids, input: $input) {
      updatedIDs
      notUpdatedIDs
      error
    }
  }
`

export const GET_SUBCONTROL_IDS_BY_CONTROL = gql`
  query GetSubcontrolIdsByControl($where: SubcontrolWhereInput) {
    subcontrols(where: $where) {
      edges {
        node {
          id
        }
      }
    }
  }
`

export const GET_CONTROLS_BY_REFCODE = gql`
  query GetControlsByRefCode($refCodeIn: [String!]) {
    controls(where: { refCodeIn: $refCodeIn }) {
      edges {
        node {
          id
          refCode
          description
          status
          controlKindName
          source
          category
          subcategory
          referenceFramework
          standardID
          ownerID
          systemOwned
          isTrustCenterControl
          internalPolicies {
            edges {
              node {
                id
                name
              }
            }
          }
          evidence {
            edges {
              node {
                id
                name
                status
              }
            }
          }
        }
      }
    }
  }
`

export const GET_CONTROLS_FOR_IMPORT_PREVIEW = gql`
  query GetControlsForImportPreview($where: ControlWhereInput, $first: Int, $after: Cursor) {
    controls(where: $where, first: $first, after: $after) {
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          id
          refCode
          referenceFramework
          referenceFrameworkRevision
          title
          description
          status
          implementationStatus
          implementationDescription
          publicRepresentation
          source
          controlOriginName
          category
          categoryID
          subcategory
          mappedCategories
          controlQuestions
          aliases
          tags
          referenceID
          auditorReferenceID
          externalID
          externalUUID
          controlKindName
          environmentName
          scopeName
          workflowEligibleMarker
          trustCenterVisibility
        }
      }
    }
  }
`

export const GET_PROGRAM_CONTROLS_BY_REFCODE = gql`
  query GetProgramControlsByRefCode($refCodeIn: [String!], $programId: ID!, $first: Int, $after: Cursor) {
    controls(where: { refCodeIn: $refCodeIn, hasProgramsWith: [{ id: $programId }] }, first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          refCode
        }
      }
    }
  }
`

export const GET_CONTROL_RELATED_CONTROLS = gql`
  query GetControlRelatedControls($controlId: ID!) {
    control(id: $controlId) {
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
        inheritedFromSubcontrolIDs
        category
        subcategory
        description
      }
    }
  }
`

export const GET_CONTROL_COMMENTS = gql`
  query GetControlComments($controlId: ID!) {
    control(id: $controlId) {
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
export const UPDATE_CONTROL_COMMENT = gql`
  mutation UpdateControlComment($updateControlCommentId: ID!, $input: UpdateNoteInput!) {
    updateControlComment(id: $updateControlCommentId, input: $input) {
      control {
        id
      }
    }
  }
`

export const DELETE_NOTE = gql`
  mutation DeleteNote($deleteNoteId: ID!) {
    deleteNote(id: $deleteNoteId) {
      deletedID
    }
  }
`

export const BULK_DELETE_CONTROL = gql`
  mutation DeleteBulkControl($ids: [ID!]!) {
    deleteBulkControl(ids: $ids) {
      deletedIDs
      notDeletedIDs
      error
    }
  }
`
export const GET_EXISTING_CONTROLS_FOR_ORGANIZATION = gql`
  query GetExistingControlsForOrganization($where: ControlWhereInput) {
    controls(where: $where) {
      edges {
        node {
          id
          refCode
          referenceFramework
          standardID
          ownerID
          systemOwned
        }
      }
    }
  }
`

export const CONTROL_DISCUSSION_FIELDS_FRAGMENT = gql`
  fragment ControlDiscussionFields on Control {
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

export const GET_CONTROL_DISCUSSION_BY_ID = gql`
  ${CONTROL_DISCUSSION_FIELDS_FRAGMENT}
  query GetControlDiscussionById($controlId: ID!) {
    control(id: $controlId) {
      ...ControlDiscussionFields
    }
  }
`

export const INSERT_CONTROL_PLATE_COMMENT = gql`
  mutation InsertControlPlateComment($updateControlId: ID!, $input: UpdateControlInput!) {
    updateControl(id: $updateControlId, input: $input) {
      control {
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

// Template controls with the framework controls they map to, so the console can
// index suggestions by ref code without a lookup per control
export const GET_TEMPLATE_CONTROLS_WITH_MAPPINGS = gql`
  query GetTemplateControlsWithMappings($where: ControlWhereInput, $after: Cursor, $first: Int) {
    controls(where: $where, after: $after, first: $first) {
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
          subcategory
          description
          relatedControls {
            id
            refCode
            referenceFramework
          }
        }
      }
    }
  }
`

export const GET_CONTROL_IDS = gql`
  query GetControlIds($where: ControlWhereInput, $first: Int = 100, $after: Cursor) {
    controls(where: $where, first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
        }
      }
    }
  }
`

export const GET_CONTROL_ACTIVITY = gql`
  query ControlActivity($where: ControlWhereInput, $orderBy: [ControlOrder!], $first: Int) {
    controls(where: $where, orderBy: $orderBy, first: $first) {
      totalCount
      edges {
        node {
          id
          refCode
          title
          createdAt
        }
      }
    }
  }
`

export const CONTROL_SUGGESTION_CANDIDATE_FIELDS = gql`
  fragment ControlSuggestionCandidateFields on Control {
    id
    refCode
    title
    description
    referenceFramework
  }
`

export const GET_CONTROL_SUGGESTION_CANDIDATES = gql`
  ${CONTROL_SUGGESTION_CANDIDATE_FIELDS}

  query GetControlSuggestionCandidates($where: ControlWhereInput, $orderBy: [ControlOrder!] = [{ field: ref_code, direction: ASC }], $first: Int, $after: Cursor) {
    controls(where: $where, orderBy: $orderBy, first: $first, after: $after) {
      totalCount
      pageInfo {
        endCursor
        hasNextPage
      }
      edges {
        node {
          ...ControlSuggestionCandidateFields
        }
      }
    }
  }
`

export const LINKED_CONTROL_FIELDS = gql`
  fragment LinkedControlFields on Control {
    id
    refCode
    title
    status
    referenceFramework
  }
`

export const GET_CONTROL_COUNT = gql`
  query GetControlCount($where: ControlWhereInput!) {
    controls(where: $where, first: 1) {
      totalCount
    }
  }
`
