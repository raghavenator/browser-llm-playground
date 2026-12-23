import { AutoModelForSequenceClassification, AutoTokenizer, type ProgressInfo } from '@huggingface/transformers'

export const JUDGE_ID = 'Xenova/mobilebert-uncased-mnli'
/** How two sentences fit together. The three add up to 1. */
export interface Fit { supports: number; neither: number; contradicts: number }
export interface Judge { weigh(pairs: [first: string, second: string][]): Promise<{ fits: Fit[]; pieces: string[]; ms: number }> }

/** Loads a 25M-parameter model trained to say whether one sentence supports or contradicts another. */
export async function loadJudge(device: 'wasm' | 'cpu', onProgress?: (p: ProgressInfo) => void): Promise<Judge> {
  const [tokenizer, model] = await Promise.all([
    AutoTokenizer.from_pretrained(JUDGE_ID, { progress_callback: onProgress }),
    AutoModelForSequenceClassification.from_pretrained(JUDGE_ID, {
      dtype: 'q8', device, progress_callback: onProgress, session_options: { intraOpNumThreads: 1 },
    }) as Promise<any>,
  ])
  const labels = Object.values(model.config.id2label as Record<string, string>).map((l) => l.toLowerCase())
  const at = { supports: labels.indexOf('entailment'), neither: labels.indexOf('neutral'), contradicts: labels.indexOf('contradiction') }
  if (Object.values(at).includes(-1)) throw new Error(`Unexpected labels: ${labels}`)
  return {
    async weigh(pairs) {
      const start = performance.now(), fits: Fit[] = []
      for (const [first, second] of pairs) {
        const { logits } = await model(tokenizer(first, { text_pair: second }))
        const scores = [...(logits.data as Float32Array)], max = Math.max(...scores)
        const odds = scores.map((s) => Math.exp(s - max)), sum = odds.reduce((a, b) => a + b)
        fits.push({ supports: odds[at.supports] / sum, neither: odds[at.neither] / sum, contradicts: odds[at.contradicts] / sum })
      }
      const [first, second] = pairs[0]
      return { fits, pieces: ['[CLS]', ...tokenizer.tokenize(first), '[SEP]', ...tokenizer.tokenize(second), '[SEP]'], ms: performance.now() - start }
    },
  }
}
