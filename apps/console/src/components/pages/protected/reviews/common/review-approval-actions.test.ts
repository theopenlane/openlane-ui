import { ReviewReviewStatus } from '@repo/codegen/src/schema'
import {
  buildCreatedReviewState,
  buildReviewActionCreateInput,
  buildReviewActionUpdateInput,
  buildReviewStatusChangeInput,
  reviewActionNotification,
  type TStoredReviewState,
} from './review-approval-actions'

const NOW = '2026-12-08T10:00:00.000Z'
const EARLIER = '2026-12-01T10:00:00.000Z'

const stored = (overrides: Partial<TStoredReviewState> = {}): TStoredReviewState => ({
  id: 'review-1',
  status: ReviewReviewStatus.IN_PROGRESS,
  approved: false,
  approvedAt: null,
  reviewedAt: null,
  ...overrides,
})

const approvedReview = stored({ status: ReviewReviewStatus.COMPLETED, approved: true, approvedAt: EARLIER, reviewedAt: EARLIER })

describe('buildReviewActionCreateInput', () => {
  test.each([
    { action: 'draft' as const, expected: { status: ReviewReviewStatus.IN_PROGRESS, approved: false } },
    { action: 'save' as const, expected: { status: ReviewReviewStatus.IN_PROGRESS, approved: false } },
    { action: 'complete' as const, expected: { status: ReviewReviewStatus.COMPLETED, approved: false, reviewedAt: NOW } },
    { action: 'completeAndApprove' as const, expected: { status: ReviewReviewStatus.COMPLETED, approved: true, approvedAt: NOW, reviewedAt: NOW } },
  ])('$action', ({ action, expected }) => {
    expect(buildReviewActionCreateInput(action, NOW)).toEqual(expected)
  })
})

describe('buildCreatedReviewState', () => {
  test('mirrors what the create input wrote', () => {
    expect(buildCreatedReviewState('review-1', 'completeAndApprove', NOW)).toEqual({
      id: 'review-1',
      status: ReviewReviewStatus.COMPLETED,
      approved: true,
      approvedAt: NOW,
      reviewedAt: NOW,
    })
  })

  test('leaves unset timestamps null', () => {
    expect(buildCreatedReviewState('review-1', 'draft', NOW)).toEqual({ id: 'review-1', status: ReviewReviewStatus.IN_PROGRESS, approved: false, approvedAt: null, reviewedAt: null })
  })
})

describe('buildReviewStatusChangeInput', () => {
  test('completing stamps reviewedAt once', () => {
    expect(buildReviewStatusChangeInput(ReviewReviewStatus.COMPLETED, stored(), NOW)).toEqual({ status: ReviewReviewStatus.COMPLETED, reviewedAt: NOW })
    expect(buildReviewStatusChangeInput(ReviewReviewStatus.COMPLETED, stored({ reviewedAt: EARLIER }), NOW)).toEqual({ status: ReviewReviewStatus.COMPLETED })
  })

  test('leaving COMPLETED clears reviewedAt and the approval', () => {
    expect(buildReviewStatusChangeInput(ReviewReviewStatus.IN_PROGRESS, approvedReview, NOW)).toEqual({
      status: ReviewReviewStatus.IN_PROGRESS,
      clearReviewedAt: true,
      approved: false,
      clearApprovedAt: true,
    })
  })

  test('the same status sends nothing', () => {
    expect(buildReviewStatusChangeInput(ReviewReviewStatus.IN_PROGRESS, stored(), NOW)).toEqual({})
    expect(buildReviewStatusChangeInput(ReviewReviewStatus.COMPLETED, approvedReview, NOW)).toEqual({})
  })

  test('no stored review sends only the status', () => {
    expect(buildReviewStatusChangeInput(ReviewReviewStatus.OPEN, null, NOW)).toEqual({ status: ReviewReviewStatus.OPEN })
  })
})

describe('buildReviewActionUpdateInput', () => {
  test('approve on a completed review sends only the approval', () => {
    expect(buildReviewActionUpdateInput('approve', stored({ status: ReviewReviewStatus.COMPLETED, reviewedAt: EARLIER }), NOW)).toEqual({ approved: true, approvedAt: NOW })
  })

  test('approve on an approved review sends nothing', () => {
    expect(buildReviewActionUpdateInput('approve', approvedReview, NOW)).toEqual({})
  })

  test('complete and approve from in progress', () => {
    expect(buildReviewActionUpdateInput('completeAndApprove', stored(), NOW)).toEqual({ status: ReviewReviewStatus.COMPLETED, reviewedAt: NOW, approved: true, approvedAt: NOW })
  })

  test('save keeps the status', () => {
    expect(buildReviewActionUpdateInput('save', approvedReview, NOW)).toEqual({})
  })

  test('draft on an approved review reopens it and clears the approval', () => {
    expect(buildReviewActionUpdateInput('draft', approvedReview, NOW)).toEqual({
      status: ReviewReviewStatus.IN_PROGRESS,
      clearReviewedAt: true,
      approved: false,
      clearApprovedAt: true,
    })
  })
})

describe('reviewActionNotification', () => {
  test.each([
    { action: 'draft' as const, didCreate: true, title: 'Draft saved', description: 'The review has been saved as In Progress.' },
    { action: 'save' as const, didCreate: false, title: 'Review updated', description: 'Your changes have been saved.' },
    { action: 'complete' as const, didCreate: true, title: 'Review created', description: 'The review has been saved as Completed.' },
    { action: 'completeAndApprove' as const, didCreate: false, title: 'Review updated', description: 'The review has been saved and approved.' },
    { action: 'approve' as const, didCreate: false, title: 'Review updated', description: 'The review has been saved and approved.' },
  ])('$action (created: $didCreate)', ({ action, didCreate, title, description }) => {
    expect(reviewActionNotification(action, didCreate)).toEqual({ title, description })
  })
})
