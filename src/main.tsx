import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { EXPERIENCES } from './experiences/index.ts'
import './styles.css'

function App() {
  const [id, setId] = useState(location.hash.slice(1))
  useEffect(() => {
    const update = () => setId(location.hash.slice(1))
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  const current = EXPERIENCES.find((e) => e.id === id) ?? EXPERIENCES[0]
  useEffect(() => { document.title = current.title }, [current])
  return (
    <>
      <nav className="menu" aria-label="Games">{EXPERIENCES.map((e) => <a key={e.id} href={`#${e.id}`} aria-current={e === current ? 'page' : undefined}>{e.title}</a>)}</nav>
      <current.Component />
    </>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
