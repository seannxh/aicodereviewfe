import { useState } from 'react'

const KEY = 'reviewai-theme'

/** Yellow by default. Only a deliberate choice is remembered. */
export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  const toggle = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    try {
      localStorage.setItem(KEY, next ? 'dark' : 'light')
    } catch {
      /* storage may be unavailable */
    }
  }

  return { dark, toggle }
}
