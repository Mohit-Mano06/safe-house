import { useLayoutEffect, useRef } from 'react'
import { Hero } from './Hero'
import { Workflow } from './Workflow'
import { Closing } from './Closing'
import { mountMotion } from './motion.js'
import { navigate } from './navigation'
import './style.css'
import './workflow.css'
import './closing.css'
import './motion.css'
export function Landing({ covered }: { covered: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => mountMotion(root.current!), [])
  return (
    <div
      id="marketing"
      ref={root}
      inert={covered}
      onClick={(e) => {
        if (
          e.target instanceof Element &&
          e.target.closest('a[href="/login"]') &&
          !e.metaKey &&
          !e.ctrlKey &&
          !e.shiftKey &&
          !e.altKey
        ) {
          e.preventDefault()
          navigate('/login')
        }
      }}
    >
      <Hero />
      <Workflow />
      <Closing />
    </div>
  )
}
