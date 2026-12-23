import { useState } from 'react'

/** index.html applies the saved or system theme before the page paints. */
export function ThemeToggle() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark')
  const toggle = () => {
    const theme = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
    setDark(!dark)
  }
  return <button type="button" onClick={toggle}>{dark ? 'Light mode' : 'Dark mode'}</button>
}
