import { loadDoodler } from './doodler.ts'
import { loadEmbedder } from './embedder.ts'
import { loadFeeler } from './feeler.ts'
import { loadJudge } from './judge.ts'
import { loadWriter } from './writer.ts'

type Progress = Parameters<typeof loadEmbedder>[1]
const MODELS = {
  embedder: async (p: Progress) => ({ embed: await loadEmbedder('wasm', p) }),
  doodler: (p: Progress) => loadDoodler('wasm', p),
  feeler: (p: Progress) => loadFeeler('wasm', p),
  judge: (p: Progress) => loadJudge('wasm', p),
  writer: (p: Progress) => loadWriter('wasm', p),
}
export type ModelName = keyof typeof MODELS

let model: Record<string, (...args: any[]) => Promise<unknown>> | undefined
let queue = Promise.resolve()
// One request at a time: the model can't run two at once.
self.onmessage = ({ data }: MessageEvent<{ id: number; load?: ModelName; method: string; args: unknown[] }>) => {
  queue = queue.then(async () => {
    const { id, load, method, args } = data
    try {
      if (load) {
        model ??= (await MODELS[load]((p) => self.postMessage({ type: 'progress', p }))) as unknown as typeof model
        self.postMessage({ id, result: true })
      } else self.postMessage({ id, result: await model![method](...args) })
    } catch (e) {
      self.postMessage({ id, error: e instanceof Error ? e.message : String(e) })
    }
  })
}
