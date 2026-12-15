import { createUIMessageStream, createUIMessageStreamResponse, generateText, Output, streamText, type StreamTextTransform, tool, type ToolSet, wrapProvider } from 'ai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'

import { NextResponse, type NextRequest } from 'next/server'

import { createSlateEditor, nanoid, type SlateEditor } from 'platejs'
import { BaseEditorKit } from '@theopenlane/ui/components/editor/editor-base-kit.tsx'
import type { ChatMessage, ToolName } from '@theopenlane/ui/components/editor/use-chat.ts'
import { markdownJoinerTransform } from '@theopenlane/ui/lib/markdown-joiner-transform'
import { z } from 'zod'

import { getChooseToolPrompt, getCommentPrompt, getEditPrompt, getGeneratePrompt } from './prompts'
import { auth } from '@/lib/auth/auth'
import { modelArmorMiddleware } from '@/lib/model-armor/ai-sdk'
import { AI_COMMAND_ERRORS } from '@/lib/ai-command/messages'
import { aiCommandErrorMessage } from './errors'

export const runtime = 'nodejs'
export const maxDuration = 60

const DEFAULT_MODEL = 'gemini-flash-latest'
const REQUEST_DEADLINE_MS = (maxDuration - 10) * 1000 // 50s
const MAX_RETRIES = 1

const google = wrapProvider({
  provider: createGoogleGenerativeAI({ headers: { Referer: process.env.NEXT_PUBLIC_SITE_URL } }),
  languageModelMiddleware: modelArmorMiddleware,
}).languageModel

// api/ai/command is used for AI-powered commands within the editor, such as commenting, editing, and generating content.
// this is different than the ai/suggestions endpoint, which is used for generating suggestions based on context outside of the editor and is from the fine-tuned model.
export async function POST(req: NextRequest) {
  const session = await auth()

  if (!session || !session.user?.accessToken) {
    return NextResponse.json({ error: AI_COMMAND_ERRORS.sessionExpired }, { status: 401 })
  }

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return NextResponse.json({ error: AI_COMMAND_ERRORS.unavailable }, { status: 503 })
  }

  const { canComment, ctx, messages: messagesRaw = [] } = await req.json()

  if (!ctx) {
    return NextResponse.json({ error: AI_COMMAND_ERRORS.unknown }, { status: 400 })
  }

  const { children, selection, toolName: toolNameParam } = ctx

  const editor = createSlateEditor({
    plugins: BaseEditorKit,
    selection,
    value: children,
  })

  const selectedModel = google(DEFAULT_MODEL)
  const isSelecting = editor.api.isExpanded()
  const deadline = AbortSignal.timeout(REQUEST_DEADLINE_MS)
  const abortSignal = AbortSignal.any([req.signal, deadline])
  const errorMessage = (error: unknown) => aiCommandErrorMessage(error, { timedOut: deadline.aborted })

  try {
    const stream = createUIMessageStream<ChatMessage>({
      execute: async ({ writer }) => {
        let toolName = toolNameParam

        if (!toolName) {
          const toolOptions: ToolName[] = ['generate', ...(isSelecting ? (['edit'] as const) : []), ...(canComment ? (['comment'] as const) : [])]
          const { output: AIToolName } = await generateText({
            model: selectedModel,
            output: Output.choice({ options: toolOptions }),
            prompt: getChooseToolPrompt({ messages: messagesRaw }),
            abortSignal,
            maxRetries: MAX_RETRIES,
          })

          writer.write({
            data: AIToolName,
            type: 'data-toolName',
          })

          toolName = AIToolName
        }

        const stream = streamText({
          experimental_transform: markdownJoinerTransform() as StreamTextTransform<ToolSet>,
          model: selectedModel,
          prompt: '',
          abortSignal,
          maxRetries: MAX_RETRIES,
          onAbort: () => {
            if (deadline.aborted) writer.write({ type: 'error', errorText: AI_COMMAND_ERRORS.timedOut })
          },
          tools: {
            comment: getCommentTool(editor, {
              abortSignal,
              errorMessage,
              messagesRaw,
              model: selectedModel,
              writer,
            }),
          },

          prepareStep: async (step) => {
            if (toolName === 'comment') {
              return {
                ...step,
                toolChoice: { toolName: 'comment', type: 'tool' },
              }
            }

            if (toolName === 'edit') {
              const editPrompt = getEditPrompt(editor, {
                isSelecting,
                messages: messagesRaw,
              })

              return {
                ...step,
                activeTools: [],
                messages: [{ role: 'user', content: editPrompt }],
                model: selectedModel,
              }
            }

            if (toolName === 'generate') {
              const generatePrompt = getGeneratePrompt(editor, {
                messages: messagesRaw,
              })

              return {
                ...step,
                activeTools: [],
                messages: [{ role: 'user', content: generatePrompt }],
                model: selectedModel,
              }
            }
          },
        })

        writer.merge(stream.toUIMessageStream({ onError: errorMessage }))
      },
      onError: errorMessage,
    })

    return createUIMessageStreamResponse({ stream })
  } catch (err) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 })
  }
}

const getCommentTool = (
  editor: SlateEditor,
  {
    abortSignal,
    errorMessage,
    messagesRaw,
    model,
    writer,
  }: {
    abortSignal: AbortSignal
    errorMessage: (error: unknown) => string
    messagesRaw: ChatMessage[]
    model: ReturnType<typeof google>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    writer: any
  },
) =>
  tool({
    description: 'Comment on the content',
    inputSchema: z.object({}),
    execute: async () => {
      let streamError: unknown
      const { elementStream } = streamText({
        model,
        abortSignal,
        maxRetries: MAX_RETRIES,
        onError: ({ error }) => {
          streamError = error
        },
        output: Output.array({
          element: z
            .object({
              blockId: z.string().describe('The id of the starting block. If the comment spans multiple blocks, use the id of the first block.'),
              comment: z.string().describe('A brief comment or explanation.'),
              content: z.string().describe(`The original document fragment. If spanning blocks, separate by two \\n\\n.`),
            })
            .describe('A single comment'),
        }),

        prompt: getCommentPrompt(editor, {
          messages: messagesRaw,
        }),
      })

      for await (const comment of elementStream) {
        writer.write({
          id: nanoid(),
          data: { comment, status: 'streaming' },
          type: 'data-comment',
        })
      }

      if (streamError !== undefined) {
        writer.write({ type: 'error', errorText: errorMessage(streamError) })
        return
      }

      writer.write({
        id: nanoid(),
        data: { comment: null, status: 'finished' },
        type: 'data-comment',
      })
    },
  })
