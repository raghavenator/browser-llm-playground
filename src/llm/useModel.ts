import { useEffect, useSyncExternalStore } from 'react'
import { createModelClient, type LoadProgress } from './client.ts'
import type { Embed } from './embedder.ts'

export type ModelState = { status: 'idle' | 'ready' } | { status: 'loading'; progress?: LoadProgress } | { status: 'error'; message: string }
const LOADED_BEFORE = 'minilm-loaded'

// One model, shared by every open game.
let state: ModelState = { status: 'idle' }
let client: ReturnType<typeof createModelClient> | undefined
const listeners = new Set<() => void>()
const set = (next: ModelState) => { state = next; listeners.forEach((l) => l()) }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

const embed: Embed = (texts) => client!.embed(texts)

async function load() {
  if (state.status === 'loading' || state.status === 'ready') return
  set({ status: 'loading' })
  try {
    client = createModelClient((progress) => { if (state.status === 'loading') set({ status: 'loading', progress }) })
    await client.load()
    localStorage.setItem(LOADED_BEFORE, '1')
    set({ status: 'ready' })
  } catch (e) {
    client?.dispose()
    client = undefined
    set({ status: 'error', message: e instanceof Error ? e.message : String(e) })
  }
}

export function useModel() {
  const current = useSyncExternalStore(subscribe, () => state)
  // Already downloaded on an earlier visit: start from the browser cache.
  useEffect(() => { if (state.status === 'idle' && localStorage.getItem(LOADED_BEFORE)) void load() }, [])
  return { state: current, load, embed }
}
