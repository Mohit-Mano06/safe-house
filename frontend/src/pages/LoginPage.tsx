import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent, KeyboardEvent, PointerEvent } from "react";
import "./LoginPage.css";
import { Cursor } from "./Cursor";
import { CURSORS } from "./cursors";
import { PALETTES } from "./palettes";

const EASE = "cubic-bezier(.2,.75,.2,1)";
const RULES = ["12+ characters", "A number", "A symbol"];
const GRADES = [
  { label: "—", tone: "#bdc4d3" },
  { label: "Weak", tone: "#fb8989" },
  { label: "Fair", tone: "#efbb68" },
  { label: "Good", tone: "#78adff" },
  { label: "Strong", tone: "#4edea3" },
];

type FieldError = { field: "email" | "password"; message: string } | null;
type Phase = "form" | "check" | "center" | "dock" | "returning";

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function animate(el: Element | null, frames: Keyframe[], duration = 280) {
  if (el && !reducedMotion()) el.animate(frames, { duration, easing: EASE });
}

const fadeUp = [
  { opacity: 0, transform: "translateY(4px)" },
  { opacity: 1, transform: "none" },
];

// Replace this timer with the workspace readiness promise when the API is connected.
const waitForWorkspace = () => pause(reducedMotion() ? 350 : 2000);

export default function LoginPage({ onPreview }: { onPreview?: () => void }) {
  const [cursor, setCursor] = useState(() => {
    const saved = localStorage.getItem("sh-cursor");
    return saved && saved in CURSORS ? saved : "Figma";
  });
  const [palette, setPalette] = useState(() => {
    const saved = localStorage.getItem("sh-palette");
    return saved && saved in PALETTES ? saved : "Ocean";
  });
  const [signup, setSignup] = useState(false);
  const [passwordStep, setPasswordStep] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<FieldError>(null);
  const [resetSent, setResetSent] = useState(false);
  const [phase, setPhase] = useState<Phase>("form");
  const [status, setStatus] = useState("");
  const [checked, setChecked] = useState(false);
  const [gap, setGap] = useState<number | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<HTMLSpanElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const replayRef = useRef<HTMLButtonElement>(null);
  const origin = useRef("");
  const busy = useRef(false);
  const focusField = useRef(false);
  const lastHeight = useRef(0);

  const rules = [
    Array.from(password).length >= 12,
    /\d/.test(password),
    /[^\p{L}\p{N}\s]/u.test(password),
  ];
  const grade = password ? 1 + rules.filter(Boolean).length : 0;
  const { label: level, tone } = GRADES[grade];
  const percent = grade * 25;
  const loading = phase !== "form";

  // Ease the card between heights as its contents change.
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    content.getAnimations().forEach((a) => a.cancel());
    const before = lastHeight.current;
    const after = content.offsetHeight;
    lastHeight.current = after;
    if (before && Math.abs(before - after) > 1) {
      animate(content, [{ height: `${before}px` }, { height: `${after}px` }], 350);
    }
  }, [signup, passwordStep, resetSent, error]);

  // Slide the highlight under the selected tab.
  useLayoutEffect(() => {
    const tabs = tabsRef.current!;
    const align = () => {
      const active = tabs.querySelectorAll("button")[+signup];
      sliderRef.current!.style.transform = `translateX(${active.offsetLeft}px)`;
      sliderRef.current!.style.width = `${active.offsetWidth}px`;
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(tabs);
    return () => observer.disconnect();
  }, [signup]);

  useEffect(() => {
    animate(headingRef.current, fadeUp);
    if (focusField.current) {
      (passwordStep ? passwordRef : emailRef).current?.focus({ preventScroll: true });
      focusField.current = false;
    }
  }, [signup, passwordStep]);

  useEffect(() => {
    if (!error) return;
    const input = (error.field === "email" ? emailRef : passwordRef).current;
    input?.focus();
    animate(
      input?.parentElement ?? null,
      [0, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      230,
    );
  }, [error]);

  useEffect(() => {
    if (!resetSent) return;
    animate(resultRef.current, [{ opacity: 0 }, { opacity: 1 }], 350);
    resultRef.current?.focus();
  }, [resetSent]);

  const showStep = (nextPassword: boolean, nextSignup = signup, focus = true) => {
    focusField.current = focus;
    setSignup(nextSignup);
    setPasswordStep(nextPassword);
    setPassword("");
    setVisible(false);
    setError(null);
    setResetSent(false);
  };

  const onTabKey = (e: KeyboardEvent, index: number) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const target = e.key === "Home" ? 0 : e.key === "End" ? 1 : 1 - index;
    if (target !== +signup) showStep(false, !!target, false);
    tabsRef.current?.querySelectorAll("button")[target].focus();
  };

  const logoTransform = (where: "center" | "dock") => {
    const { offsetWidth: w, offsetHeight: h } = brandRef.current!;
    const center = where === "center";
    const scale = center
      ? Math.min(1.85, (innerWidth * 0.76) / w)
      : Math.min(0.8, (innerWidth - 157) / w);
    const x = center ? (innerWidth - w * scale) / 2 : Math.min(64, Math.max(16, innerWidth * 0.04));
    const y = center ? (innerHeight - h * scale) / 2 : (76 - h * scale) / 2;
    return `translate3d(${x}px,${y}px,0) scale(${scale})`;
  };

  const moveLogo = async (where: "center" | "dock", duration: number) => {
    const brand = brandRef.current;
    if (!brand) return;
    const from = getComputedStyle(brand).transform;
    const to = logoTransform(where);
    brand.style.transform = to;
    setPhase(where);
    if (reducedMotion()) return;
    await brand
      .animate([{ transform: from }, { transform: to }], {
        duration,
        easing: "cubic-bezier(.65,0,.2,1)",
      })
      .finished.catch(() => {});
  };

  useEffect(() => {
    if (phase !== "center" && phase !== "dock") return;
    const reposition = () => {
      const brand = brandRef.current!;
      brand.getAnimations().forEach((a) => a.cancel());
      brand.style.transform = logoTransform(phase);
    };
    addEventListener("resize", reposition);
    return () => removeEventListener("resize", reposition);
  }, [phase]);

  useEffect(() => {
    if (phase !== "dock") return;
    animate(dockRef.current, [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], 850);
  }, [phase]);

  // Demo-only sign-in sequence: spinner, check mark, then the logo docks at the top.
  const arrive = async (provider: "Email" | "Google") => {
    if (busy.current) return;
    busy.current = true;
    setPassword("");
    setVisible(false);
    (document.activeElement as HTMLElement | null)?.blur();
    await Promise.race([document.fonts.ready, pause(300)]);

    const brand = brandRef.current;
    if (!brand) return;
    const box = brand.getBoundingClientRect();
    setGap(box.height + 26);
    origin.current = `translate3d(${box.left}px,${box.top}px,0)`;
    brand.style.transform = origin.current;
    setChecked(false);
    setStatus(
      provider === "Google"
        ? `Google ${signup ? "signup" : "sign-in"} preview`
        : signup
          ? "Creating account…"
          : "Signing in…",
    );
    setPhase("check");

    await pause(reducedMotion() ? 250 : 920);
    setChecked(true);
    setStatus(signup ? "Signup preview complete" : "Sign-in preview complete");
    await pause(reducedMotion() ? 450 : 900);
    if (stageRef.current) stageRef.current.style.opacity = "0";
    await pause(reducedMotion() ? 0 : 250);
    await moveLogo("center", 810);
    await waitForWorkspace();
    await moveLogo("dock", 870);
    if (brandRef.current && onPreview) return onPreview();
    replayRef.current?.focus({ preventScroll: true });
  };

  const replay = async () => {
    const brand = brandRef.current;
    if (phase !== "dock" || !brand) return;
    setPhase("returning");
    const from = getComputedStyle(brand).transform;
    brand.style.transform = origin.current;
    if (!reducedMotion()) {
      await brand.animate([{ transform: from }, { transform: origin.current }], {
        duration: 520,
        easing: "cubic-bezier(.3,0,.2,1)",
      }).finished;
    }
    brand.style.transform = "";
    (brand.firstElementChild as HTMLElement).style.animation = "none";
    busy.current = false;
    setGap(null);
    setPhase("form");
    setEmail("");
    setRemember(false);
    showStep(false, signup, false);
  };

  useEffect(() => {
    if (phase === "check") animate(stageRef.current, [{ opacity: 0 }, { opacity: 1 }], 360);
  }, [phase]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (busy.current) return;
    if (!passwordStep) {
      const address = email.trim();
      setEmail(address);
      const input = emailRef.current!;
      input.value = address;
      if (!input.validity.valid || !/^.+@[^@\s]+\.[^@\s]+$/.test(address)) {
        return setError({ field: "email", message: "Enter a valid work email address." });
      }
      return showStep(true);
    }
    if (!password) return setError({ field: "password", message: "Enter your password." });
    if (signup && !rules.every(Boolean)) {
      return setError({ field: "password", message: "Meet all three requirements to continue." });
    }
    void arrive("Email");
  };

  // Pointer-tracking spotlight on the card.
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch" || reducedMotion()) return;
    const card = cardRef.current!;
    const box = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - box.left}px`);
    card.style.setProperty("--my", `${e.clientY - box.top}px`);
  };

  return (
    <div
      className={loading ? "sh-login loading" : "sh-login"}
      data-cursor={cursor}
      style={{ "--glow": PALETTES[palette][1] } as CSSProperties}
    >
      <Cursor name={cursor} />
      <div className="bg-ambient-aura" aria-hidden="true">
        {PALETTES[palette].map((colour, i) => (
          <i key={i} style={{ "--blob": colour } as CSSProperties} />
        ))}
      </div>

      <main>
        <header ref={brandRef}>
          <div>
            <img src="/safehouse-logo.svg" alt="SafeHouse emblem" />
            <span>SafeHouse</span>
          </div>
        </header>
        {gap !== null && <div style={{ height: gap }} />}

        <section aria-label="Workspace authentication">
          <div
            ref={cardRef}
            className="frosted-glass-card spotlight-card"
            onPointerMove={onPointerMove}
            inert={loading}
          >
            <div className="spotlight-glow" aria-hidden="true" />

            <div className="relative" ref={contentRef}>
              <div hidden={resetSent}>
                <div role="tablist" aria-label="Authentication mode" ref={tabsRef}>
                  <span id="slider" ref={sliderRef} />
                  {["Sign in", "Create account"].map((name, i) => (
                    <button
                      key={name}
                      id={`tab-${i}`}
                      type="button"
                      role="tab"
                      className="auth-mode-tab"
                      aria-selected={i === +signup}
                      aria-controls="panel"
                      tabIndex={i === +signup ? 0 : -1}
                      onClick={() => i !== +signup && showStep(false, !!i, false)}
                      onKeyDown={(e) => onTabKey(e, i)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              <div id="panel" role="tabpanel" aria-labelledby={`tab-${+signup}`} hidden={resetSent}>
                <form className={passwordStep ? "password" : ""} onSubmit={onSubmit} noValidate>
                  <div ref={headingRef}>
                    <h2>
                      {signup ? (passwordStep ? "Create a password" : "Create your account") : "Welcome back"}
                    </h2>
                    <p>
                      {passwordStep ? (
                        <>
                          <span title={email}>{email}</span>
                          <button type="button" onClick={() => showStep(false)}>Edit</button>
                        </>
                      ) : signup ? (
                        "Enter your work email to get started."
                      ) : (
                        "Sign in to your SafeHouse workspace."
                      )}
                    </p>
                  </div>

                  <div className="swipe">
                    <div id="track">
                      <div id="mail" inert={passwordStep}>
                        <label>
                          <span>Work email</span>
                          <div className="relative">
                            <svg className="envelope" viewBox="0 0 24 24" aria-hidden="true">
                              <rect x="3" y="5" width="18" height="14" rx="2" />
                              <path d="m4 7 8 6 8-6" />
                            </svg>
                            <input
                              ref={emailRef}
                              id="email-input"
                              type="email"
                              placeholder="name@company.com"
                              inputMode="email"
                              autoComplete="username"
                              required
                              readOnly={passwordStep}
                              value={email}
                              onChange={(e) => {
                                setEmail(e.target.value);
                                setError(null);
                              }}
                              aria-invalid={error?.field === "email" || undefined}
                              aria-describedby="email-error"
                            />
                          </div>
                          <span id="email-error" role="alert" hidden={error?.field !== "email"}>
                            {error?.message}
                          </span>
                        </label>
                      </div>

                      <div inert={!passwordStep}>
                        <div className="between">
                          <label htmlFor="password-input">Password</label>
                          <button
                            id="forgot-password-btn"
                            type="button"
                            hidden={signup}
                            onClick={() => {
                              setPassword("");
                              setVisible(false);
                              setResetSent(true);
                            }}
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <input
                            ref={passwordRef}
                            id="password-input"
                            type={visible ? "text" : "password"}
                            placeholder="Enter your password"
                            autoComplete={signup ? "new-password" : "current-password"}
                            disabled={!passwordStep}
                            required
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setError(null);
                            }}
                            aria-invalid={error?.field === "password" || undefined}
                            aria-describedby={signup ? "password-error rules" : "password-error"}
                          />
                          <button
                            type="button"
                            id="toggle-password-btn"
                            aria-label={visible ? "Hide password" : "Show password"}
                            aria-pressed={visible}
                            onClick={() => {
                              setVisible(!visible);
                              passwordRef.current?.focus();
                            }}
                          >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
                              <circle cx="12" cy="12" r="3" />
                              <path id="slash" d="M3 3L21 21" />
                            </svg>
                          </button>
                        </div>
                        <span id="password-error" role="alert" hidden={error?.field !== "password"}>
                          {error?.message}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div id="meter" hidden={!passwordStep || !signup} style={{ "--tone": tone } as React.CSSProperties}>
                    <div
                      className="rail"
                      role="meter"
                      aria-label="Password strength"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={percent}
                    >
                      <div id="fill" style={{ width: `${percent}%`, boxShadow: password ? `0 0 10px ${tone}55` : "none" }} />
                    </div>
                    <div className="between">
                      <span>Password strength</span>
                      <strong id="level" aria-live="polite">{level}</strong>
                    </div>
                    <div id="rules">
                      {RULES.map((rule, i) => (
                        <span key={rule} className={rules[i] ? "met" : ""}>{rule}</span>
                      ))}
                    </div>
                  </div>

                  <label id="remember" hidden={!passwordStep || signup}>
                    <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />{" "}
                    Remember me for 30 days
                  </label>

                  <button id="step-1-submit" type="submit">
                    <span>{passwordStep ? (signup ? "Create account" : "Sign in") : "Continue with email"}</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12H20M13 5L20 12L13 19" /></svg>
                  </button>

                  <div id="alternative" hidden={passwordStep}>
                    <div>
                      <div />
                      <span>or</span>
                      <div />
                    </div>
                    <button id="google" type="button" onClick={() => void arrive("Google")}>
                      <svg viewBox="0 0 24 24" aria-hidden="true" style={{ stroke: "none" }}>
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09Z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z" />
                        <path fill="#FBBC05" d="M5.84 14.11a6.61 6.61 0 0 1 0-4.22V7.05H2.15a11 11 0 0 0 0 9.9z" />
                        <path fill="#EA4335" d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.85 6.05l3.69 2.84C6.71 7.29 9.14 5.36 12 5.36Z" />
                      </svg>
                      <span>{signup ? "Sign up with Google" : "Sign in with Google"}</span>
                    </button>
                  </div>
                </form>
              </div>

              <div id="result" hidden={!resetSent} tabIndex={-1} ref={resultRef}>
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <circle cx="24" cy="24" r="22" />
                  <path d="M14 24l7 7 13-14" />
                </svg>
                <h2>Password reset preview</h2>
                <p>A reset link would go to your work email. No email was sent.</p>
                <button type="button" id="return" onClick={() => showStep(false)}>
                  {signup ? "Back to create account" : "Back to sign in"}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <span>SafeHouse · Private workspace built for collaboration and shipping.</span>
        <span>Demo only · Use sample details</span>
        <label>
          Background
          <select
            value={palette}
            onChange={(event) => {
              setPalette(event.target.value);
              localStorage.setItem("sh-palette", event.target.value);
            }}
          >
            {Object.keys(PALETTES).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          Cursor
          <select
            value={cursor}
            onChange={(event) => {
              setCursor(event.target.value);
              localStorage.setItem("sh-cursor", event.target.value);
            }}
          >
            {Object.keys(CURSORS).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </footer>

      {phase === "check" && (
        <div id="stage" ref={stageRef} className={checked ? "checked" : ""} role="status" aria-live="polite">
          <svg id="ring" viewBox="0 0 64 64" aria-hidden="true">
            <circle cx="32" cy="32" r="27" stroke="#ffffff16" />
            <circle className="arc" cx="32" cy="32" r="27" pathLength={100} />
            <path className="tick" d="M20 32l8 8 16-17" pathLength={100} />
          </svg>
          <span id="status">{status}</span>
        </div>
      )}

      {phase === "dock" && (
        <div id="demoHeader" ref={dockRef}>
          <button id="replay" type="button" ref={replayRef} onClick={() => void replay()}>
            Back to login
          </button>
        </div>
      )}
    </div>
  );
}
