import { pipeline, type FeatureExtractionPipeline, type ProgressInfo } from '@huggingface/transformers'

export const MODEL_ID = 'Xenova/all-MiniLM-L6-v2'

export interface EmbedResult { vectors: number[][]; tokens: string[][]; ms: number }
export type Embed = (texts: string[]) => Promise<EmbedResult>

/** Loads MiniLM (8-bit, CPU). Works in a browser worker and in Node. */
export async function loadEmbedder(
  device: 'wasm' | 'cpu',
  onProgress?: (p: ProgressInfo) => void,
): Promise<Embed> {
  const pipe = (await pipeline('feature-extraction', MODEL_ID, {
    dtype: 'q8', device, progress_callback: onProgress,
  })) as FeatureExtractionPipeline
  return async (texts) => {
    const start = performance.now()
    const out = await pipe(texts, { pooling: 'mean', normalize: true })
    return {
      vectors: out.tolist() as number[][],
      tokens: texts.map((t) => pipe.tokenizer.tokenize(t)),
      ms: performance.now() - start,
    }
  }
}
