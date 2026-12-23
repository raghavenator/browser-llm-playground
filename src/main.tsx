import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { EXPERIENCES } from './experiences/index.ts'
import { ThemeToggle } from './shared/ThemeToggle.tsx'
import './styles.css'

const fromHash = () => EXPERIENCES.find((e) => e.id === location.hash.slice(1)) ?? EXPERIENCES[0]

function App() {
  const [current, setCurrent] = useState(fromHash)
  // Games open on first visit, then stay open but hidden, so switching tabs never loses a round.
  const [opened, setOpened] = useState([current])
  useEffect(() => {
    const update = () => {
      const next = fromHash()
      setCurrent(next)
      setOpened((o) => (o.includes(next) ? o : [...o, next]))
    }
    addEventListener('hashchange', update)
    return () => removeEventListener('hashchange', update)
  }, [])
  useEffect(() => { document.title = current.title }, [current])
  return (
    <>
      <div className="top">
        <nav className="menu" aria-label="Games">{EXPERIENCES.map((e) => <a key={e.id} href={`#${e.id}`} aria-current={e === current ? 'page' : undefined}>{e.title}</a>)}</nav>
        <ThemeToggle />
      </div>
      {opened.map((e) => <div key={e.id} hidden={e !== current}><e.Component /></div>)}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
