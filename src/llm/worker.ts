import { loadEmbedder, type Embed } from './embedder.ts'

let embed: Embed | undefined
self.onmessage = async ({ data }: MessageEvent<{ id: number; type: 'load' | 'embed'; texts?: string[] }>) => {
  const { id } = data
  try {
    if (data.type === 'load') {
      embed ??= await loadEmbedder('wasm', (p) => self.postMessage({ type: 'progress', p }))
      self.postMessage({ id, result: true })
    } else {
      self.postMessage({ id, result: await embed!(data.texts!) })
    }
  } catch (e) {
    self.postMessage({ id, error: e instanceof Error ? e.message : String(e) })
  }
}
