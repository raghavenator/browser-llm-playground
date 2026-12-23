import { AutoModelForImageClassification, Tensor, type ProgressInfo } from '@huggingface/transformers'
import { GRID } from './pixels.ts'

export const DOODLER_ID = 'Xenova/quickdraw-mobilevit-small'
export interface Sight { top: { name: string; chance: number }[]; ms: number }
export interface Doodler { look(pixels: Float32Array): Promise<Sight> }

/** Loads a 5M-parameter doodle classifier. The 8-bit version gets most doodles wrong, so this uses 16-bit. */
export async function loadDoodler(device: 'wasm' | 'cpu', onProgress?: (p: ProgressInfo) => void): Promise<Doodler> {
  const model: any = await AutoModelForImageClassification.from_pretrained(DOODLER_ID, {
    dtype: 'fp16', device, progress_callback: onProgress, session_options: { intraOpNumThreads: 1 },
  })
  const names: Record<number, string> = model.config.id2label
  return {
    async look(pixels) {
      const start = performance.now()
      const { logits } = await model({ pixel_values: new Tensor('float32', pixels, [1, 1, GRID, GRID]) })
      const scores = [...(logits.data as Float32Array)], max = Math.max(...scores)
      const odds = scores.map((s) => Math.exp(s - max)), sum = odds.reduce((a, b) => a + b)
      const top = odds.map((o, i) => ({ name: names[i], chance: o / sum })).sort((a, b) => b.chance - a.chance).slice(0, 6)
      return { top, ms: performance.now() - start }
    },
  }
}
