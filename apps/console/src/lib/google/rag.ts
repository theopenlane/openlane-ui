import { getGoogleAuth } from '@/lib/google/google-auth'

export type RagContext = { text: string; sourceUri?: string }

type RagContextsResponse = { contexts?: { contexts?: Partial<RagContext>[] } }

type RetrieveRagContextsParams = {
  projectId: string
  location: string
  corpusId: string
  text: string
  topK?: number
  signal?: AbortSignal
}

export const retrieveRagContexts = async ({ projectId, location, corpusId, text, topK, signal }: RetrieveRagContextsParams): Promise<RagContext[]> => {
  const parent = `projects/${projectId}/locations/${location}`
  const response = await getGoogleAuth().request<RagContextsResponse>({
    url: `https://${location}-aiplatform.googleapis.com/v1/${parent}:retrieveContexts`,
    method: 'POST',
    data: {
      query: topK !== undefined ? { text, ragRetrievalConfig: { topK } } : { text },
      vertexRagStore: { ragResources: [{ ragCorpus: `${parent}/ragCorpora/${corpusId}` }] },
    },
    signal,
  })
  return (response.data.contexts?.contexts ?? []).flatMap((context) => (context.text ? [{ text: context.text, sourceUri: context.sourceUri || undefined }] : []))
}
