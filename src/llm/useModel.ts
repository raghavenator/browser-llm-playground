import { useEffect, useSyncExternalStore } from 'react'
import { createModelClient, type LoadProgress } from './client.ts'
import type { Doodler } from './doodler.ts'
import type { Embed } from './embedder.ts'
import type { Feeler } from './feeler.ts'
import type { Judge } from './judge.ts'
import type { ModelName } from './worker.ts'
import type { Writer } from './writer.ts'

export type ModelState = { status: 'idle' | 'ready' } | { status: 'loading'; progress?: LoadProgress } | { status: 'error'; message: string }

/** One model, shared by every open game that uses it. */
function createStore(model: ModelName, loadedBefore: string) {
  let state: ModelState = { status: 'idle' }
  let client: ReturnType<typeof createModelClient> | undefined
  const listeners = new Set<() => void>()
  const set = (next: ModelState) => { state = next; listeners.forEach((l) => l()) }
  const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

  async function load() {
    if (state.status === 'loading' || state.status === 'ready') return
    set({ status: 'loading' })
    try {
      client = createModelClient(model, (progress) => { if (state.status === 'loading') set({ status: 'loading', progress }) })
      await client.load()
      localStorage.setItem(loadedBefore, '1')
      set({ status: 'ready' })
    } catch (e) {
      client?.dispose()
      client = undefined
      set({ status: 'error', message: e instanceof Error ? e.message : String(e) })
    }
  }
  function useStore() {
    const current = useSyncExternalStore(subscribe, () => state)
    // Already downloaded on an earlier visit: start from the browser cache.
    useEffect(() => { if (state.status === 'idle' && localStorage.getItem(loadedBefore)) void load() }, [])
    return { state: current, load }
  }
  return { useStore, run: <T,>(method: string, ...args: unknown[]) => client!.run<T>(method, ...args) }
}

const embedder = createStore('embedder', 'minilm-loaded')
const embed: Embed = (texts) => embedder.run('embed', texts)
export const useModel = () => ({ ...embedder.useStore(), embed })

const doodles = createStore('doodler', 'doodler-loaded')
const doodler: Doodler = { look: (pixels) => doodles.run('look', pixels) }
export const useDoodler = () => ({ ...doodles.useStore(), doodler })

const court = createStore('judge', 'judge-loaded')
const judge: Judge = { weigh: (pairs) => court.run('weigh', pairs) }
export const useJudge = () => ({ ...court.useStore(), judge })

const heart = createStore('feeler', 'feeler-loaded')
const feeler: Feeler = { feel: (texts) => heart.run('feel', texts) }
export const useFeeler = () => ({ ...heart.useStore(), feeler })

const storyWriter = createStore('writer', 'writer-loaded')
const writer: Writer = {
  start: (...args) => storyWriter.run('start', ...args),
  write: (...args) => storyWriter.run('write', ...args),
  answer: (...args) => storyWriter.run('answer', ...args),
}
export const useWriter = () => ({ ...storyWriter.useStore(), writer })
