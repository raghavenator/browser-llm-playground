import { useCallback, useEffect, useState } from 'react'
import { createModelClient, type LoadProgress } from './client.ts'
import type { Embed } from './embedder.ts'

export type ModelState = { status: 'idle' | 'ready' } | { status: 'loading'; progress?: LoadProgress } | { status: 'error'; message: string }
const LOADED_BEFORE = 'minilm-loaded'

let client: ReturnType<typeof createModelClient> | undefined
let report: ((p: LoadProgress) => void) | undefined

/** `warmUp` runs once after loading, before the model is reported ready. */
export function useModel(warmUp: (embed: Embed) => Promise<unknown>) {
  const [state, setState] = useState<ModelState>({ status: 'idle' })
  const load = useCallback(async () => {
    setState({ status: 'loading' })
    report = (progress) => setState((s) => (s.status === 'loading' ? { status: 'loading', progress } : s))
    try {
      client ??= createModelClient((p) => report?.(p))
      await client.load()
      await warmUp(client.embed)
      localStorage.setItem(LOADED_BEFORE, '1')
      setState({ status: 'ready' })
    } catch (e) {
      client?.dispose()
      client = undefined
      setState({ status: 'error', message: e instanceof Error ? e.message : String(e) })
    }
  }, [warmUp])
  // Already downloaded on an earlier visit: start from the browser cache.
  useEffect(() => { if (localStorage.getItem(LOADED_BEFORE)) void load() }, [load])
  const embed: Embed = useCallback((texts) => client!.embed(texts), [])
  return { state, load, embed }
}
