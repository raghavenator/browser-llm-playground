import type { ModelName } from './worker.ts'

export interface LoadProgress { loaded: number; total: number }

/** Runs one model in its own web worker so the page stays responsive. */
export function createModelClient(model: ModelName, onProgress: (p: LoadProgress) => void) {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  const pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>()
  const files = new Map<string, LoadProgress>()
  let nextId = 0

  const fail = (message: string) => {
    pending.forEach((p) => p.reject(new Error(message)))
    pending.clear()
  }
  worker.onerror = (e) => fail(e.message || 'The model worker failed to start')
  worker.onmessage = ({ data }) => {
    if (data.type === 'progress') {
      const { status, file, loaded, total } = data.p
      if (status === 'progress' && total) {
        files.set(file, { loaded, total })
        const all = [...files.values()]
        onProgress({ loaded: all.reduce((s, f) => s + f.loaded, 0), total: all.reduce((s, f) => s + f.total, 0) })
      }
      return
    }
    const p = pending.get(data.id)
    pending.delete(data.id)
    if (data.error) p?.reject(new Error(data.error))
    else p?.resolve(data.result)
  }
  const call = <T,>(msg: object) => new Promise<T>((resolve, reject) => {
    const id = nextId++
    pending.set(id, { resolve, reject })
    worker.postMessage({ id, ...msg })
  })
  return {
    load: () => call<true>({ load: model }),
    run: <T,>(method: string, ...args: unknown[]) => call<T>({ method, args }),
    dispose: () => worker.terminate(),
  }
}
