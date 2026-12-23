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
  const { Component } = EXPERIENCES.find((e) => e.id === id) ?? EXPERIENCES[0]
  return (
    <>
      {EXPERIENCES.length > 1 && <nav className="menu">{EXPERIENCES.map((e) => <a key={e.id} href={`#${e.id}`}>{e.title}</a>)}</nav>}
      <Component />
    </>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
