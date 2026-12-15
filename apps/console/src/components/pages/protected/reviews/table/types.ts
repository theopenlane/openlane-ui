import { type GenericTablePageConfig, type EnumOptionsGeneric } from '@/components/shared/crud-base/page'
import { type GenericDetailsSheetConfig, type RenderFieldsProps } from '@/components/shared/crud-base/generic-sheet'

import {
  ReviewOrderField,
  type ReviewWhereInput,
  type CreateReviewInput,
  type CreateReviewMutation,
  type UpdateReviewInput,
  type UpdateReviewMutation,
  ExportExportType,
  OrderDirection,
} from '@repo/codegen/src/schema'
import { TableKeyEnum } from '@theopenlane/ui/table-key'
import { ObjectTypes, ObjectNames } from '@repo/codegen/src/type-names'
import { type ReviewDetailNode, type ReviewsNodeNonNull } from '@/lib/graphql-hooks/review'
import { type ReviewFormData } from '../hooks/use-form-schema'

type TFormData = ReviewFormData
type TData = ReviewsNodeNonNull
type TSheetData = ReviewDetailNode
type TUpdateInput = UpdateReviewInput
type TUpdateData = UpdateReviewMutation
type TCreateInput = CreateReviewInput
type TCreateData = CreateReviewMutation
type TWhereInput = ReviewWhereInput
type TOrderField = ReviewOrderField

export const objectType = ObjectTypes.REVIEW
export const objectName = ObjectNames.REVIEW
export const tableKey = TableKeyEnum.REVIEW
export const exportType = ExportExportType.REVIEW
export const orderFieldEnum = ReviewOrderField
export const defaultSorting = [{ field: ReviewOrderField.updated_at, direction: OrderDirection.DESC }]

type ReviewEnumKeys = 'environmentOptions' | 'scopeOptions' | 'reviewKindOptions' | 'reviewClassificationOptions' | 'tagOptions' | 'statusOptions'

export type EnumOptions = EnumOptionsGeneric<ReviewEnumKeys>

export type { EnumCreateHandlers } from '@/components/shared/crud-base/page'

export type ReviewTablePageConfig = GenericTablePageConfig<TData, TFormData, TUpdateInput, TUpdateData, TCreateInput, TCreateData, TWhereInput, TOrderField, TSheetData>

export type ReviewSheetConfig = GenericDetailsSheetConfig<TFormData, TSheetData, TUpdateInput, TUpdateData, TCreateInput, TCreateData>

export type ReviewFieldProps = RenderFieldsProps<TSheetData, TUpdateInput>
