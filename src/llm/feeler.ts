import { AutoModelForSequenceClassification, AutoTokenizer, type ProgressInfo } from '@huggingface/transformers'

export const FEELER_ID = 'minuva/MiniLMv2-goemotions-v2-onnx'
/** The chance of each feeling, by name. They're scored separately, so they don't add up to 1. */
export type Feelings = Record<string, number>
export interface Feeler { feel(texts: string[]): Promise<{ feelings: Feelings[]; pieces: string[]; ms: number }> }

/** Loads a 30M-parameter model trained to spot 28 feelings in a message. */
export async function loadFeeler(device: 'wasm' | 'cpu', onProgress?: (p: ProgressInfo) => void): Promise<Feeler> {
  const [tokenizer, model] = await Promise.all([
    AutoTokenizer.from_pretrained(FEELER_ID, { progress_callback: onProgress }),
    // The file is already 8-bit; "fp32" only stops the library adding a suffix to its name.
    AutoModelForSequenceClassification.from_pretrained(FEELER_ID, {
      dtype: 'fp32', model_file_name: 'model_optimized_quantized', subfolder: '', device, progress_callback: onProgress, session_options: { intraOpNumThreads: 1 },
    }) as Promise<any>,
  ])
  const labels = Object.values(model.config.id2label as Record<string, string>)
  return {
    async feel(texts) {
      const start = performance.now(), feelings: Feelings[] = []
      for (const text of texts) {
        const { logits } = await model(tokenizer(text))
        feelings.push(Object.fromEntries([...(logits.data as Float32Array)].map((x, i) => [labels[i], 1 / (1 + Math.exp(-x))])))
      }
      return { feelings, pieces: tokenizer.tokenize(texts[0]).map((p: string) => p.replace('Ġ', '')), ms: performance.now() - start }
    },
  }
}
