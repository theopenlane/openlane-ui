import { docsAIRegion, docsHelpDemo, docsRagCorpusID, googleProjectID } from '@repo/dally/ai'
import { fetchGcsFile, getDocsGenAI } from '@/lib/docs-help/clients'
import { generateControlTitles, generatePublicRepresentation, summarizeChunks } from '@/lib/docs-help/ai'
import { retrieveRagContexts } from '@/lib/google/rag'
import type { ScreenedGenAI } from '@/lib/google/vertex-genai'
import { sanitizePrompt } from '@/lib/model-armor/sanitize'
import type { DocsProvider } from '@/lib/docs-help/types'

const vertexProvider = (genAI: ScreenedGenAI): DocsProvider => ({
  retrieve: async (query, { topK, signal } = {}) =>
    retrieveRagContexts({ projectId: googleProjectID, location: docsAIRegion, corpusId: docsRagCorpusID, text: await sanitizePrompt(query, signal), topK, signal }),
  pageText: fetchGcsFile,
  summarize: (chunks, query, signal) => summarizeChunks(genAI, chunks, query, signal),
  controlTitles: (controls, signal) => generateControlTitles(genAI, controls, signal),
  publicRepresentation: (input, signal) => generatePublicRepresentation(genAI, input, signal),
})

export const getDocsProvider = async (): Promise<DocsProvider | null> => {
  if (docsHelpDemo) return (await import('@/lib/docs-help/demo')).demoDocsProvider

  const genAI = getDocsGenAI()
  return genAI ? vertexProvider(genAI) : null
}
