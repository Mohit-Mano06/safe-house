import emblemUrl from '@/assets/logo.svg?inline'
import emblemSvg from '@/assets/logo.svg?raw'
import { useLayoutEffect, useRef, useState } from 'react'
import { navigate } from '@/routes/navigation'
import { animate, reduced } from '@/lib/animation'
import { Projects } from '../placeholder/Projects'
import { AuthForm } from './AuthForm'
import type { User } from 'firebase/auth'
import { signOutWorkspace } from '@/services/firebase'
import { authErrorMessage } from '@/services/authErrors.mjs'
import './auth.css'
import '../projects/projects.css'

// The same logo, with its stacks sliding out and back while it flies to the header after sign-in.
// Three 1.1s pulls fit inside the center (2810ms) and dock (870ms) phases.
const liveEmblemUrl = 'data:image/svg+xml,' + encodeURIComponent(emblemSvg.replace('</svg>', `<style>
  @media (prefers-reduced-motion: no-preference) {
    .stack { animation: pull 1.1s ease-in-out 3 both; }
    .stack-2 { animation-delay: .18s; }
    .stack-3 { animation-delay: .36s; }
    @keyframes pull { 50% { transform: translateX(var(--out)); } }
  }
</style></svg>`))

type Phase = 'form' | 'check' | 'checked' | 'fade' | 'center' | 'dock' | 'projects' | 'returning'
function position(brand: HTMLElement, center: boolean) {
  const w = brand.offsetWidth,
    h = brand.offsetHeight
  const scale = center
    ? Math.min(1.85, (innerWidth * 0.76) / w)
    : Math.min(0.8, (innerWidth - 157) / w)
  const x = center ? (innerWidth - w * scale) / 2 : Math.min(64, Math.max(16, innerWidth * 0.04))
  const y = center ? (innerHeight - h * scale) / 2 : (76 - h * scale) / 2
  return 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + scale + ')'
}
export function AuthShell({ path, user, initializing, configurationError }: { path: string; user: User | null; initializing: boolean; configurationError: string }) {
  const brand = useRef<HTMLElement>(null),
    origin = useRef(''),
    stage = useRef<HTMLDivElement>(null)
  const [gap, setGap] = useState(74)
  const [phase, setPhase] = useState<Phase>(path === '/projects' && user ? 'projects' : 'form')
  const [google, setGoogle] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const signup = path === '/register',
    busy = phase !== 'form'
  const dock = phase === 'dock' || phase === 'projects'
  const visible = ['check', 'checked', 'fade'].includes(phase)
  useLayoutEffect(() => {
    // On direct links and reload, wait for Firebase rather than opening sample data to anonymous users.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronize the animated phase before the browser paints the restored route.
    if (path === '/projects' && user && phase === 'form') setPhase('projects')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- discard the project phase immediately on session loss or route change.
    if (phase === 'projects' && !signingOut && (path !== '/projects' || !user)) setPhase('form')
  }, [path, user, phase, signingOut])
  useLayoutEffect(() => {
    const logo = brand.current!,
      fast = reduced()
    let motion: Animation | undefined, timeout: number | undefined
    function next(p: Phase, delay: number) {
      timeout = window.setTimeout(() => setPhase(p), delay)
    }
    if (phase === 'check') {
      animate(stage.current, [{ opacity: 0 }, { opacity: 1 }], 360)
      next('checked', fast ? 250 : 920)
    }
    if (phase === 'checked') next('fade', fast ? 450 : 900)
    if (phase === 'fade') next('center', fast ? 0 : 250)
    if (phase === 'center' || dock || phase === 'returning') {
      const before = getComputedStyle(logo).transform
      const to = phase === 'returning' ? origin.current : position(logo, phase === 'center')
      logo.style.transform = to
      if (phase !== 'projects')
        motion = animate(
          logo,
          [{ transform: before }, { transform: to }],
          phase === 'center' ? 810 : phase === 'dock' ? 870 : 520,
          phase === 'returning' ? 'cubic-bezier(.3,0,.2,1)' : 'cubic-bezier(.65,0,.2,1)',
        )
      if (phase === 'center') next('dock', fast ? 350 : 2810)
      if (phase === 'dock')
        timeout = window.setTimeout(
          () => {
            setPhase('projects')
            navigate('/projects', true)
          },
          fast ? 0 : 870,
        )
      if (phase === 'returning') next('form', fast ? 0 : 520)
    }
    if (phase === 'form') logo.style.transform = ''
    function resize() {
      if (phase === 'center' || dock) {
        motion?.cancel()
        logo.style.transform = position(logo, phase === 'center')
      }
    }
    window.addEventListener('resize', resize)
    return () => {
      clearTimeout(timeout)
      motion?.cancel()
      window.removeEventListener('resize', resize)
    }
  }, [phase, dock])
  function arrive(method: 'Google' | 'Email') {
    if (busy) return
    const logo = brand.current!,
      rect = logo.getBoundingClientRect()
    setGap(rect.height + 26)
    origin.current = 'translate3d(' + rect.left + 'px,' + rect.top + 'px,0)'
    logo.style.transform = origin.current
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    setGoogle(method === 'Google')
    setPhase('check')
  }
  async function signOut() {
    if (signingOut) return
    setSigningOut(true)
    setSignOutError('')
    try {
      await signOutWorkspace()
      navigate('/login', true)
      setPhase(origin.current ? 'returning' : 'form')
    } catch (error) {
      setSignOutError(authErrorMessage(error))
    } finally {
      setSigningOut(false)
    }
  }
  return (
    <div id="authShell" className={busy ? 'loading' : ''}>
      <button type="button" id="backHome" onClick={() => navigate('/', true)}>
        ← Home
      </button>
      <div className="bg-ambient-aura" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <main>
        <header ref={brand}>
          <div>
            <img src={phase === 'center' || phase === 'dock' ? liveEmblemUrl : emblemUrl} width={60} height={60} alt="SafeHouse emblem" />
            <span>SafeHouse</span>
          </div>
        </header>
        {busy && <div style={{ height: gap }} />}
        <AuthForm
          key={phase === 'projects' || phase === 'returning' ? 'reset' : signup ? 'signup' : 'session'}
          busy={busy}
          signup={signup}
          initializing={initializing}
          configurationError={configurationError}
          onSuccess={arrive}
        />
      </main>
      <footer inert={busy}>
        <span>SafeHouse · Private workspace built for collaboration and shipping.</span>
        <span>Invite-only authentication · Sample projects</span>
      </footer>
      <div
        ref={stage}
        id="stage"
        hidden={!visible}
        className={phase === 'check' ? '' : 'checked'}
        style={{ opacity: phase === 'fade' ? 0 : 1 }}
        role="status"
        aria-live="polite"
      >
        <svg id="ring" viewBox="0 0 64 64" aria-hidden="true">
          <circle cx="32" cy="32" r="27" style={{ stroke: 'light-dark(var(--l-14213916, #14213916), #ffffff16)' }} />
          <circle className="arc" cx="32" cy="32" r="27" pathLength="100" />
          <path className="tick" d="M20 32l8 8 16-17" pathLength="100" />
        </svg>
        <span id="status">
          {phase === 'check'
            ? google
              ? 'Finishing Google sign-in'
              : 'Finishing sign-in'
            : 'Signed in'}
        </span>
      </div>
      {dock && user && <Projects ready={phase === 'projects'} signOut={() => void signOut()} user={user} signingOut={signingOut} signOutError={signOutError} />}
    </div>
  )
}
