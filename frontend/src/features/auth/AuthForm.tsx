import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { animate, fade, reduced } from '@/lib/animation'
import { navigate } from '@/routes/navigation'
import { passwordStrength } from './password.mjs'
import { GoogleIcon } from './GoogleIcon'
import './hold.css'
import { createAccount, signedInMember, resetWorkspacePassword, signInWithEmail, signInWithGoogle } from '@/services/firebase'
import { authErrorMessage } from '@/services/authErrors.mjs'

function Meter({ value }: { value: string }) {
  const { tone, rules, label, percent } = passwordStrength(value)
  return (
    <div id="meter" style={{ '--tone': tone } as CSSProperties}>
      <div
        className="rail"
        role="meter"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div
          id="fill"
          style={{ width: percent + '%', boxShadow: value ? '0 0 10px ' + tone + '55' : 'none' }}
        />
      </div>
      <div className="between">
        <span>Password strength</span>
        <strong id="level" aria-live="polite">
          {label}
        </strong>
      </div>
      <div id="rules">
        {['12+ characters', 'A number', 'A symbol'].map((v, i) => (
          <span key={v} className={rules[i] ? 'met' : ''}>
            {v}
          </span>
        ))}
      </div>
    </div>
  )
}

function useSpotlight() {
  const target = useRef({ x: 0, y: 0, tx: 0, ty: 0, frame: 0 })
  useLayoutEffect(() => () => cancelAnimationFrame(target.current.frame), [])
  return (e: PointerEvent<HTMLDivElement>) => {
    if (reduced() || e.pointerType === 'touch') return
    const card = e.currentTarget,
      r = card.getBoundingClientRect(),
      s = target.current
    s.tx = e.clientX - r.left
    s.ty = e.clientY - r.top
    function light() {
      s.x += (s.tx - s.x) * 0.18
      s.y += (s.ty - s.y) * 0.18
      card.style.setProperty('--mx', s.x + 'px')
      card.style.setProperty('--my', s.y + 'px')
      s.frame = Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > 0.3 ? requestAnimationFrame(light) : 0
    }
    if (!s.frame) light()
  }
}

// keep in step with the fill duration in hold.css
const HOLD_MS = 1000

type Props = { signup: boolean; busy: boolean; initializing: boolean; configurationError: string; onSuccess: (method: 'Google' | 'Email') => void }
export function AuthForm({ signup, busy, initializing, configurationError, onSuccess }: Props) {
  const [email, setEmail] = useState(''),
    [value, setValue] = useState(''),
    [step, setStep] = useState<'email' | 'password' | 'reset' | 'invite' | 'active'>('email')
  const [visible, setVisible] = useState(false),
    [error, setError] = useState('')
  const [remember, setRemember] = useState(false)
  const heldSince = useRef(0)
  const [pending, setPending] = useState<'Email' | 'Google' | 'Reset' | null>(null)
  const password = step === 'password',
    reset = step !== 'email' && !password
  const disabled = busy || initializing || !!pending
  const content = useRef<HTMLDivElement>(null),
    mail = useRef<HTMLInputElement>(null),
    pass = useRef<HTMLInputElement>(null),
    tabs = useRef<HTMLDivElement>(null)
  const previous = useRef(0),
    focusAfter = useRef(false),
    heightMotion = useRef<Animation | undefined>(undefined)
  const light = useSpotlight()
  function change(next: typeof step, focus = true) {
    setError('')
    setVisible(false)
    setValue('')
    setStep(next)
    focusAfter.current = focus
  }
  useLayoutEffect(() => {
    const container = content.current!,
      bar = tabs.current!
    const align = () => {
      const selected = bar.querySelector<HTMLButtonElement>('[aria-selected=true]')!,
        slider = bar.querySelector<HTMLElement>('#slider')!
      slider.style.transform = 'translateX(' + selected.offsetLeft + 'px)'
      slider.style.width = selected.offsetWidth + 'px'
    }
    align()
    const ro = new ResizeObserver(align)
    ro.observe(bar)
    if (reset) {
      const result = container.querySelector<HTMLElement>('#result')!
      animate(result, [{ opacity: 0 }, { opacity: 1 }], 350)
      result.focus()
    } else {
      animate(container.querySelector('h2')?.parentElement ?? null, fade)
      animate(container.querySelector('#step-1-submit span'), fade)
      animate(
        container.querySelector(password ? (signup ? '#meter' : '#remember') : '#alternative'),
        fade,
        340,
      )
      if (focusAfter.current) (password ? pass : mail).current?.focus({ preventScroll: true })
    }
    focusAfter.current = false
    return () => ro.disconnect()
  }, [step, signup])
  useLayoutEffect(() => {
    const box = content.current!
    heightMotion.current?.cancel()
    const height = box.offsetHeight
    if (previous.current && Math.abs(previous.current - height) > 1)
      heightMotion.current = animate(
        box,
        [{ height: previous.current + 'px' }, { height: height + 'px' }],
        350,
      )
    previous.current = height
  }, [step, signup, error])
  function setupError(err: unknown) {
    const reason = (err as Error)?.message
    if (reason === 'already-signed-in') return navigate('/projects', true)
    if (reason === 'already-active') {
      return change('active', false)
    }
    setError(authErrorMessage(err))
  }
  useEffect(() => {
    if (!signup) return
    let active = true
    signedInMember().then(user => {
      if (active && user) navigate('/projects', true)
    }).catch(err => { if (active) setupError(err) })
    return () => { active = false }
  }, [signup])
  function invalid(message: string) {
    setError(message)
    const field = (password ? pass : mail).current!
    field.focus()
    animate(
      field.parentElement,
      [0, -3, 3, 0].map((n) => ({ transform: 'translateX(' + n + 'px)' })),
      230,
    )
  }
  function complete(method: 'Google' | 'Email') {
    setValue('')
    setVisible(false)
    onSuccess(method)
  }
  async function authenticate(method: 'Email' | 'Google') {
    if (disabled) return
    setPending(method)
    setError('')
    try {
      if (method === 'Google') await signInWithGoogle()
      else if (signup) {
        if (!passwordStrength(value).valid) return invalid('Meet all three password requirements.')
        await createAccount(email,value)
        change('invite', false)
        return
      }
      else await signInWithEmail(email, value, remember)
      complete(method)
    } catch (error) {
      if (signup) setupError(error)
      else setError(authErrorMessage(error))
    } finally {
      setPending(null)
    }
  }
  async function requestReset() {
    if (disabled) return
    setPending('Reset')
    setError('')
    try {
      await resetWorkspacePassword(email)
      change('reset', false)
    } catch (error) {
      setError(authErrorMessage(error))
    } finally {
      setPending(null)
    }
  }
  const submit = initializing ? 'Checking session…' : pending === 'Email' ? (signup ? 'Creating account…' : 'Signing in…')
    : pending === 'Reset' ? 'Sending reset link…' : password ? (signup ? 'Create account' : 'Sign in') : 'Continue with email'
  return (
    <section aria-label="Workspace authentication" aria-busy={disabled} inert={busy}>
      <div
        id="auth-spotlight-card"
        className="frosted-glass-card spotlight-card"
        onPointerMove={light}
      >
        <div className="spotlight-glow" aria-hidden="true" />
        <div className="relative" ref={content}>
          <div hidden={reset}>
            <div role="tablist" aria-label="Authentication mode" ref={tabs}>
              <span id="slider" />
              {['Sign in', 'Create account'].map((name, i) => (
                <button
                  key={name}
                  id={i ? 'tab-signup' : 'tab-signin'}
                  type="button"
                  role="tab"
                  aria-controls="panel"
                  className="auth-mode-tab"
                  aria-selected={signup === !!i}
                  tabIndex={signup === !!i ? 0 : -1}
                  disabled={disabled}
                  onClick={() => {
                    if (signup !== !!i) {
                      change('email', false)
                      navigate(i ? '/register' : '/login', true)
                    }
                  }}
                  onKeyDown={(e) => {
                    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
                    e.preventDefault()
                    const target =
                      tabs.current!.querySelectorAll('button')[
                        e.key === 'Home' ? 0 : e.key === 'End' ? 1 : 1 - i
                      ]
                    target.click()
                    target.focus()
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div
            id="panel"
            role="tabpanel"
            hidden={reset}
            aria-labelledby={signup ? 'tab-signup' : 'tab-signin'}
          >
            <form
              id="step-1-form"
              className={password ? 'password' : ''}
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                if (disabled) return
                if (!password) {
                  const trimmed = email.trim()
                  setEmail(trimmed)
                  if (!mail.current!.validity.valid || !/^.+@[^@\s]+\.[^@\s]+$/.test(trimmed))
                    return invalid('Enter a valid work email address.')
                  return change('password')
                }
                if (!value) return invalid('Enter your password.')
                void authenticate('Email')
              }}
            >
              <div>
                <h2 id="step-1-heading">
                  {signup
                    ? password
                      ? 'Create a password'
                      : 'Create your account'
                    : 'Welcome back'}
                </h2>
                <p id="step-1-sub">
                  {password ? (
                    <>
                      <span title={email}>{email}</span>
                      <button type="button" disabled={disabled} onClick={() => change('email')}>
                        Edit
                      </button>
                    </>
                  ) : signup ? (
                    'Use your invited work email. We’ll verify it after you choose a password.'
                  ) : (
                    'Use Google or sign in with your work email.'
                  )}
                </p>
              </div>
              <div className="swipe">
                <div id="track">
                  <div id="mail" inert={password}>
                    <label>
                      <span>Work email</span>
                      <div className="relative">
                        <svg className="envelope" viewBox="0 0 24 24" aria-hidden="true">
                          <rect x="3" y="5" width="18" height="14" rx="2" />
                          <path d="m4 7 8 6 8-6" />
                        </svg>
                        <input
                          ref={mail}
                          id="email-input"
                          type="email"
                          placeholder="name@company.com"
                          inputMode="email"
                          autoComplete="username"
                          required
                          aria-describedby="email-error"
                          aria-invalid={!password && !!error}
                          value={email}
                          readOnly={password}
                          disabled={disabled}
                          onChange={(e) => {
                            setEmail(e.target.value)
                            setError('')
                          }}
                        />
                      </div>
                      <span id="email-error" role="alert" hidden={password || !error}>
                        {!password && error}
                      </span>
                    </label>
                  </div>
                  <div id="method-password-panel" hidden={signup && !password} style={signup && !password ? {display:"none"} : undefined} inert={!password}>
                    <div className="between">
                      <label htmlFor="password-input">Password</label>
                      <button
                        id="forgot-password-btn"
                        type="button"
                        hidden={signup}
                        disabled={disabled}
                        onClick={() => void requestReset()}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        ref={pass}
                        id="password-input"
                        type={visible ? 'text' : 'password'}
                        placeholder="Enter your password"
                        disabled={!password || disabled}
                        required
                        aria-describedby={signup ? 'password-error rules' : 'password-error'}
                        aria-invalid={password && !!error}
                        autoComplete={signup ? 'new-password' : 'current-password'}
                        value={value}
                        onChange={(e) => {
                          setValue(e.target.value)
                          setError('')
                        }}
                      />
                      <button
                        type="button"
                        id="toggle-password-btn"
                        aria-label={visible ? 'Hide password' : 'Show password'}
                        aria-pressed={visible}
                        disabled={disabled}
                        onClick={() => {
                          setVisible(!visible)
                          pass.current!.focus()
                        }}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
                          <circle cx="12" cy="12" r="3" />
                          <path id="slash" d="M3 3L21 21" />
                        </svg>
                      </button>
                    </div>
                    <span id="password-error" role="alert" hidden={!error || !password}>
                      {password && error}
                    </span>
                  </div>
                </div>
              </div>
              {password && signup && <Meter value={value} />}
              <label id="remember" hidden={!password || signup}>
                <input type="checkbox" checked={remember} disabled={disabled} onChange={e => setRemember(e.target.checked)} /> Keep me signed in on this device
              </label>
              {(configurationError || initializing) && <span role="status">{configurationError || 'Checking your session…'}</span>}
              <button id="step-1-submit" type="submit" disabled={disabled || !!configurationError}>
                <span>{submit}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 12H20M13 5L20 12L13 19" />
                </svg>
              </button>
              <div id="alternative" hidden={password}>
                <div>
                  <div />
                  <span>or</span>
                  <div />
                </div>
                <button
                  id="google"
                  type="button"
                  disabled={disabled || !!configurationError}
                  // Pointer users hold until the fill is full; keyboard and screen reader clicks (detail 0) act at once.
                  onPointerDown={(e) => { if (e.button === 0) heldSince.current = e.timeStamp }}
                  onPointerLeave={() => { heldSince.current = 0 }}
                  onPointerCancel={() => { heldSince.current = 0 }}
                  onPointerUp={(e) => {
                    const full = heldSince.current > 0 && e.timeStamp - heldSince.current >= HOLD_MS
                    heldSince.current = 0
                    if (full) void authenticate('Google')
                  }}
                  onClick={(e) => { if (e.detail === 0) void authenticate('Google') }}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  <svg className="hold-beam" aria-hidden="true">
                    <linearGradient id="google-beam" x1="0" x2="1">
                      <stop offset="0.1" stopColor="#4285f4" />
                      <stop offset="0.37" stopColor="#ea4335" />
                      <stop offset="0.63" stopColor="#fbbc05" />
                      <stop offset="0.9" stopColor="#34a853" />
                    </linearGradient>
                    <rect width="100%" height="100%" rx="11" pathLength="1" />
                  </svg>
                  <GoogleIcon />
                  <span>{pending === 'Google' ? 'Connecting to Google…' : signup ? 'Hold to continue with Google' : 'Hold to sign in with Google'}</span>
                </button>
              </div>
            </form>
          </div>
          <div id="result" hidden={!reset} tabIndex={-1}>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="22" />
              <path d="M14 24l7 7 13-14" />
            </svg>
            <h2>{step === 'active' ? 'Account already active' : 'Check your inbox'}</h2>
            <p>{step === 'active' ? authErrorMessage(new Error('already-active'))
              : step === 'invite' ? 'Open the verification email, then sign in with the password you chose. To resend, repeat Create account with the same password.' : 'If an account exists for this email, you will receive a password reset link. Check your spam folder too.'}</p>
            <button id="return" type="button" onClick={() => { change('email'); navigate('/login', true) }}>
              Back to sign in
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
