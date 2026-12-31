import { useState, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun } from 'lucide-react'
import { reduced } from '@/lib/animation'
import './ThemeToggle.css'
import './palette-light.css'

const root = document.documentElement
// Applied on import so a saved light theme is in place before the first paint.
root.classList.toggle('light', localStorage.getItem('theme') === 'light')

const FLOW_MS = 1700

// A drop spreading from (x, y): a growing circle whose edge ripples like water and settles as it lands.
function liquidFrames(x: number, y: number) {
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const swell = Math.min(70, reach * 0.06)
  return Array.from({ length: 61 }, (_, frame) => {
    const t = frame / 60
    const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
    const points = Array.from({ length: 120 }, (_, i) => {
      const a = (i / 120) * Math.PI * 2
      const wave = Math.sin(a * 5 + t * 9) * 0.65 + Math.sin(a * 8 - t * 13) * 0.35
      // The extra 2 * swell keeps the deepest trough past the far corner on the last frame.
      const base = eased * (reach + 2 * swell)
      // Waves grow with the drop, so a small one stays round.
      const r = Math.max(0, base + wave * Math.min(swell, base * 0.08) * Math.sin(Math.PI * t))
      return `${(x + r * Math.cos(a)).toFixed(1)}px ${(y + r * Math.sin(a)).toFixed(1)}px`
    })
    return `polygon(${points.join(',')})`
  })
}

export function ThemeToggle() {
  const [light, setLight] = useState(() => root.classList.contains('light'))

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const next = !light
    const apply = () => {
      flushSync(() => setLight(next))
      root.classList.toggle('light', next)
      localStorage.setItem('theme', next ? 'light' : 'dark')
    }
    if (!document.startViewTransition || reduced()) apply()
    else {
      const frames = liquidFrames(box.x + box.width / 2, box.y + box.height / 2)
      document.startViewTransition(apply).ready.then(
        () => root.animate({ clipPath: frames }, { duration: FLOW_MS, pseudoElement: '::view-transition-new(root)' }),
        () => {}, // a newer click skipped this transition
      )
    }
  }

  const label = light ? 'Switch to dark mode' : 'Switch to light mode'
  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={label} title={label}>
      {light ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
    </button>
  )
}
