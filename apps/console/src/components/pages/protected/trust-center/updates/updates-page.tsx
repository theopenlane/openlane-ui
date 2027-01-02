'use client'

import { NoteTrustCenterUpdateType, type UpdateNoteInput } from '@repo/codegen/src/schema'
import React, { use, useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { omit, orClear, useDirtyInput, type TFieldMappers, passthrough } from '@/hooks/useDirtyInput'
import { Keyboard, Megaphone, Pencil, Loader2, Trash2 } from 'lucide-react'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@theopenlane/ui/form'
import { Button } from '@theopenlane/ui/button'
import { Checkbox } from '@theopenlane/ui/checkbox'
import { Textarea } from '@theopenlane/ui/textarea'
import { Card, CardContent } from '@theopenlane/ui/cardpanel'
import { useGetTrustCenter, useGetTrustCenterPosts, type TrustCenterPostNode, useUpdateTrustCenter, useUpdateTrustCenterPost } from '@/lib/graphql-hooks/trust-center'
import { Label } from '@theopenlane/ui/label'
import { formatDate, formatDateOnly } from '@/utils/date'
import { parseErrorMessage } from '@/utils/graphQlErrorMatcher'
import { useNotification } from '@/hooks/useNotification'
import { ConfirmationDialog } from '@theopenlane/ui/confirmation-dialog'
import { SaveButton } from '@/components/shared/save-button/save-button'
import { CancelButton } from '@/components/shared/cancel-button.tsx/cancel-button'
import { Input } from '@theopenlane/ui/input'
import { BreadcrumbContext } from '@/providers/BreadcrumbContext'
import { useAccountRoles } from '@/lib/query-hooks/permissions'
import { canEdit } from '@/lib/authz/utils'
import { ObjectTypes } from '@repo/codegen/src/type-names'
import { useSession } from 'next-auth/react'
import { useQueryErrorNotification } from '@/hooks/useQueryErrorNotification'
import { UpdatesSkeleton } from './updates-skeleton'
import { Badge } from '@theopenlane/ui/badge'
import { UpdateMetaFields } from './update-meta-fields'
import { createFormSchema, DEFAULT_UPDATE_META, editFormSchema, type UpdateFormValues } from './update-schema'
import { optionLabel, UPDATE_TYPE_OPTIONS } from '../shared/service-options'

const POST_UPDATE_FIELDS = {
  title: orClear('clearTitle'),
  notifySubscribers: omit,
  text: passthrough,
  updateType: orClear('clearUpdateType'),
  isPublic: orClear('clearIsPublic'),
  displayDate: orClear('clearDisplayDate'),
} satisfies TFieldMappers<UpdateFormValues, UpdateNoteInput>

export default function UpdatesSection() {
  const { setCrumbs } = use(BreadcrumbContext)
  const [editingPostId, setEditingPostId] = useState<string | null>(null)
  const [postToDelete, setPostToDelete] = useState<string | null>(null)

  const { successNotification, errorNotification } = useNotification()
  const { data: trustCenterData, isLoading: isTrustCenterLoading } = useGetTrustCenter()
  const trustCenterID = trustCenterData?.trustCenters?.edges?.[0]?.node?.id ?? ''
  const { data: tcPermission, isLoading: isTcPermissionLoading } = useAccountRoles(ObjectTypes.TRUST_CENTER, trustCenterID)
  const { data: session } = useSession()
  const canEditTc = canEdit(tcPermission?.roles, session)
  const isResolvingTcPermission = isTrustCenterLoading || isTcPermissionLoading

  const { posts, isLoadingPosts, error: postsError } = useGetTrustCenterPosts()
  useQueryErrorNotification({ error: postsError, description: 'Failed to load updates' })

  const { mutateAsync: updateTrustCenter, isPending: isCreating } = useUpdateTrustCenter()
  const { mutateAsync: updatePost, isPending: isUpdating } = useUpdateTrustCenterPost()

  const createForm = useForm<UpdateFormValues>({
    resolver: zodResolver(createFormSchema),
    defaultValues: { text: '', title: '', notifySubscribers: false, ...DEFAULT_UPDATE_META },
  })

  const editForm = useForm<UpdateFormValues>({
    resolver: zodResolver(editFormSchema),
    defaultValues: { text: '', title: '', ...DEFAULT_UPDATE_META },
  })

  const buildDirtyEditInput = useDirtyInput(editForm)

  const createTextValue = useWatch({ control: createForm.control, name: 'text' })
  const isCreatingPublicUpdate = useWatch({ control: createForm.control, name: 'isPublic' })
  const editTextValue = useWatch({ control: editForm.control, name: 'text' })

  const createCharsRemaining = 280 - (createTextValue?.length || 0)
  const editCharsRemaining = 280 - (editTextValue?.length || 0)

  // --- Handlers ---

  const handleCreateSubmit = async (values: UpdateFormValues) => {
    try {
      await updateTrustCenter({
        updateTrustCenterId: trustCenterID,
        input: {
          addPost: {
            text: values.text,
            title: values.title,
            notifySubscribers: values.isPublic && values.notifySubscribers,
            updateType: values.updateType,
            isPublic: values.isPublic,
            displayDate: values.displayDate || undefined,
          },
        },
      })
      successNotification({ title: 'Update published', description: 'Your trust center update has been successfully posted.' })
      createForm.reset()
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    }
  }

  const handleUpdateSubmit = async (values: UpdateFormValues) => {
    if (!editingPostId) return
    try {
      const input = await buildDirtyEditInput<UpdateNoteInput>(values, POST_UPDATE_FIELDS)

      if (Object.keys(input).length > 0) {
        await updatePost({ updateTrustCenterPostId: editingPostId, input })
      }
      successNotification({ title: 'Update saved', description: 'The changes to your post have been saved.' })
      setEditingPostId(null)
      editForm.reset()
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    }
  }

  const handleDelete = async () => {
    if (!postToDelete) return
    try {
      await updateTrustCenter({ updateTrustCenterId: trustCenterID, input: { removePostIDs: [postToDelete] } })
      successNotification({ title: 'Update deleted', description: 'The post has been removed.' })
      setPostToDelete(null)
    } catch (error) {
      errorNotification({ title: 'Error', description: parseErrorMessage(error) })
    }
  }

  const startEditing = (post: TrustCenterPostNode) => {
    setEditingPostId(post.id)
    editForm.reset({
      text: post.text,
      title: post.title ?? '',
      updateType: post.updateType ?? NoteTrustCenterUpdateType.GENERAL,
      isPublic: post.isPublic ?? true,
      displayDate: post.displayDate ?? '',
    })
  }

  const cancelEditing = () => {
    setEditingPostId(null)
    editForm.reset()
  }

  useEffect(() => {
    setCrumbs([
      { label: 'Home', href: '/dashboard' },
      { label: 'Trust Center', href: '/trust-center/overview' },
      { label: 'Updates', href: '/trust-center/updates' },
    ])
  }, [setCrumbs])

  return (
    <div className="w-full max-w-7xl mx-auto p-6 space-y-6 min-h-screen text-foreground">
      <h1 className="text-2xl font-bold tracking-tight mb-8">Updates</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 items-start gap-6">
        <Card aria-busy={isResolvingTcPermission || undefined} className={editingPostId || !canEditTc ? 'opacity-50 pointer-events-none' : ''}>
          <CardContent className="pt-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold">Share Update</h2>

              <p className="text-sm text-muted-foreground">Share brief updates about changes in your security practices.</p>
            </div>

            <Form {...createForm}>
              <form onSubmit={createForm.handleSubmit(handleCreateSubmit)} className="space-y-2">
                <FormField
                  control={createForm.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem className="mt-6">
                      <FormLabel>Title</FormLabel>

                      <FormControl>
                        <Input placeholder="Add a title" className="bg-background" {...field} />
                      </FormControl>
                      <FormMessage error={createForm.formState.errors.title} />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createForm.control}
                  name="text"
                  render={({ field }) => (
                    <FormItem className="mt-6">
                      <FormLabel>Description</FormLabel>

                      <FormControl>
                        <Textarea placeholder="Write an update..." className="min-h-30 bg-background" {...field} />
                      </FormControl>
                      <FormMessage error={createForm.formState.errors.text} />
                    </FormItem>
                  )}
                />

                <UpdateMetaFields form={createForm} />

                <FormField
                  control={createForm.control}
                  name="notifySubscribers"
                  render={({ field }) => (
                    <FormItem className="mt-6">
                      <div className="flex items-center gap-2">
                        <FormControl>
                          <Checkbox checked={isCreatingPublicUpdate && !!field.value} disabled={!isCreatingPublicUpdate} onCheckedChange={(checked) => field.onChange(checked === true)} />
                        </FormControl>
                        <FormLabel className="!mt-0 cursor-pointer">Email subscribers about this update</FormLabel>
                      </div>
                    </FormItem>
                  )}
                />

                <div className="flex items-center justify-between pt-4">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Keyboard size={16} />

                    <span className={createCharsRemaining < 0 ? 'text-destructive font-medium' : ''}>{createCharsRemaining} characters remaining</span>
                  </div>

                  <Button type="submit" disabled={isCreating || !!editingPostId} icon={isCreating ? <Loader2 className="animate-spin" /> : <Megaphone />} iconPosition="left">
                    Publish Update
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <div className="relative min-h-100">
          {isLoadingPosts ? (
            <UpdatesSkeleton />
          ) : postsError ? null : posts.length === 0 ? (
            <div className="absolute inset-0 border-2 border-dashed rounded-lg flex flex-col items-center justify-center text-center p-8">
              <Megaphone size={24} className="mb-4 text-muted-foreground" />
              <h3 className="text-sm font-medium mb-1 text-foreground">No updates posted yet</h3>
              <p className="text-sm text-muted-foreground">Send your first update to see them here</p>
            </div>
          ) : (
            <div className="space-y-4 overflow-y-auto max-h-175 pr-2">
              {posts.map((edge) => {
                const post = edge?.node
                if (!post) return null
                const isBeingEdited = editingPostId === post.id

                return (
                  <Card key={post.id}>
                    <CardContent className="p-4">
                      {isBeingEdited ? (
                        <div className="space-y-3">
                          <Label>Title</Label>
                          <Input autoFocus className="bg-background text-sm" {...editForm.register('title')} />
                          <FormMessage error={editForm.formState.errors.title} />
                          <Label>Description</Label>
                          <Textarea autoFocus className="min-h-25 bg-background text-sm" {...editForm.register('text')} />
                          <FormMessage error={editForm.formState.errors.text} />
                          <UpdateMetaFields form={editForm} />
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Keyboard size={16} />
                              <span className={editCharsRemaining < 0 ? 'text-destructive font-medium' : ''}>{editCharsRemaining} characters remaining</span>
                            </div>
                            <div className="flex gap-2">
                              <CancelButton onClick={cancelEditing}></CancelButton>
                              <SaveButton isSaving={isUpdating} onClick={editForm.handleSubmit(handleUpdateSubmit)} disabled={isUpdating} />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <Badge variant="blue">{optionLabel(UPDATE_TYPE_OPTIONS, post.updateType ?? NoteTrustCenterUpdateType.GENERAL)}</Badge>
                            {post.isPublic === false && <Badge variant="outline">Private</Badge>}
                            {post.displayDate && <p className="text-xs text-muted-foreground">{formatDateOnly(post.displayDate)}</p>}
                          </div>
                          <p className="text-sm leading-relaxed flex-1">{post.title}</p>
                          <p className="text-sm text-muted-foreground leading-relaxed flex-1">{post.text}</p>
                          <div className="flex justify-between mt-1">
                            <p className="text-muted-foreground text-sm">{formatDate(post.updatedAt)}</p>
                            <div className="flex gap-3">
                              {canEditTc && (
                                <button aria-label="Edit update" className="text-muted-foreground" onClick={() => startEditing(post)} disabled={!!editingPostId}>
                                  <Pencil size={16} />
                                </button>
                              )}
                              {canEditTc && (
                                <button aria-label="Delete update" className="text-muted-foreground " onClick={() => setPostToDelete(post.id)} disabled={!!editingPostId}>
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <ConfirmationDialog
        open={!!postToDelete}
        onOpenChange={(open) => !open && setPostToDelete(null)}
        onConfirm={handleDelete}
        title="Delete Update"
        description="Are you sure you want to delete this update? This action cannot be undone."
      />
    </div>
  )
}
