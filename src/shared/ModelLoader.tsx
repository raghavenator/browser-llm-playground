import type { ModelState } from '../llm/useModel.ts'

const mb = (n: number) => (n / 1e6).toFixed(0)

export function ModelLoader({ state, load, size = 30 }: { state: ModelState; load: () => void; size?: number }) {
  if (state.status === 'loading') return (
    <div className="loader">
      <p>{state.progress ? `Loading the AI: ${mb(state.progress.loaded)} of ${mb(state.progress.total)} MB` : 'Starting the AI…'}</p>
      <progress max={1} value={state.progress ? state.progress.loaded / state.progress.total : undefined} />
    </div>
  )
  return (
    <div className="loader">
      {state.status === 'error' && <p className="error" role="alert">The AI couldn't load: {state.message}. Check your connection and try again.</p>}
      <button className="primary" onClick={load}>{state.status === 'error' ? 'Try again' : `Load the AI (about ${size} MB)`}</button>
      <p className="note">It downloads once, then runs on your device. What you type stays in your browser.</p>
    </div>
  )
}
