import { useEffect, useLayoutEffect, useState, useRef } from 'react'
import type { User } from 'firebase/auth'
import { useRoute, navigate } from './routes/navigation'
import { Landing } from './features/landing/Landing'
import { AuthShell } from './features/auth/AuthShell'
import { animate } from './lib/animation'
import { watchWorkspaceAuth } from './services/firebase'
import { shouldRedirectProjectRoute } from './services/authPolicy.mjs'
import './base.css'
import { ThemeToggle } from './components/ThemeToggle'

export default function App() {
  const path = useRoute()
  const [session, setSession] = useState<{ loading: boolean; user: User | null; error: string }>({ loading: true, user: null, error: '' })
  useEffect(() => watchWorkspaceAuth(
    user => setSession({ loading: false, user, error: '' }),
    error => setSession({ loading: false, user: null, error }),
  ), [])
  useEffect(() => {
    if (shouldRedirectProjectRoute(path, session.loading, session.user)) navigate('/login', true)
  }, [path, session.loading, session.user])
  const visible = path !== '/'
  const [shown, setShown] = useState(visible)
  const overlay = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const frames = [
      { opacity: 0, transform: 'scale(1.018)' },
      { opacity: 1, transform: 'scale(1)' },
    ]
    if (visible && !shown) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- mount the overlay before painting so its entry animation can run.
      setShown(true)
      return
    }
    if (!shown) return
    document.body.style.overflow = 'hidden'
    const motion = animate(
      overlay.current,
      visible ? frames : frames.reverse(),
      visible ? 480 : 340,
      'cubic-bezier(.22,.75,.22,1)',
    )
    if (!visible) {
      if (motion) motion.onfinish = () => setShown(false)
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reduced-motion users should not retain an invisible overlay.
      else setShown(false)
    }
    return () => {
      motion?.cancel()
      document.body.style.overflow = ''
    }
  }, [visible, shown])
  return (
    <>
      <ThemeToggle />
      <Landing covered={visible || shown} />
      {shown && (
        <div id="loginView" ref={overlay} inert={!visible}>
          <AuthShell path={path} user={session.user} initializing={session.loading} configurationError={session.error} />
        </div>
      )}
    </>
  )
}
