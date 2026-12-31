import emblemUrl from '@/assets/logo.svg?inline'
import type { CSSProperties } from 'react'
function AssembledLogo() {
  return (
    <svg className="mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
      <defs>
        <linearGradient id="sh-accent" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: 'light-dark(var(--l-008b56, #008b56), #4EDEA3)' }} />
          <stop offset="100%" style={{ stopColor: 'light-dark(var(--l-2563eb, #2563eb), #2563EB)' }} />
        </linearGradient>
        <linearGradient id="sh-ice" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style={{ stopColor: 'light-dark(var(--l-18253e, #18253e), #F8FAFC)' }} />
          <stop offset="100%" style={{ stopColor: 'light-dark(var(--l-25344d, #25344d), #DCE8F8)' }} />
        </linearGradient>
        <clipPath id="roofCut">
          <rect id="cut" x="0" y="0" width="512" height="0" />
        </clipPath>
      </defs>

      <g id="roof" clipPath="url(#roofCut)">
        <path d="M256 76L76 218H120L256 112L392 218H436L256 76Z" fill="url(#sh-ice)" />
        <rect x="138" y="106" width="32" height="62" rx="2" fill="url(#sh-ice)" />
      </g>
      <g id="peak">
        <path d="M256 132L172 198H206L256 158L306 198H340L256 132Z" fill="url(#sh-accent)" />
      </g>
      <g className="row">
        <rect x="138" y="226" width="222" height="48" rx="8" fill="url(#sh-ice)" />
        <rect x="150" y="238" width="24" height="24" rx="5" fill="url(#sh-accent)" />
        <rect x="186" y="242" width="110" height="6" rx="3" style={{ fill: 'light-dark(var(--l-f9feff, #f9feff), #1E293B)' }} opacity="0.75" />
        <rect x="186" y="254" width="68" height="6" rx="3" style={{ fill: 'light-dark(var(--l-f9feff, #f9feff), #1E293B)' }} opacity="0.55" />
      </g>
      <g className="row">
        <rect x="110" y="286" width="222" height="48" rx="8" fill="url(#sh-ice)" />
        <rect x="122" y="298" width="24" height="24" rx="5" fill="url(#sh-accent)" />
        <rect x="158" y="302" width="110" height="6" rx="3" style={{ fill: 'light-dark(var(--l-f9feff, #f9feff), #1E293B)' }} opacity="0.75" />
        <rect x="158" y="314" width="68" height="6" rx="3" style={{ fill: 'light-dark(var(--l-f9feff, #f9feff), #1E293B)' }} opacity="0.55" />
        <rect x="344" y="286" width="48" height="48" rx="8" fill="url(#sh-accent)" />
      </g>
      <g className="row">
        <rect x="138" y="346" width="166" height="48" rx="8" fill="url(#sh-ice)" />
        <rect x="150" y="358" width="24" height="24" rx="5" fill="url(#sh-accent)" />
        <rect x="186" y="362" width="82" height="6" rx="3" style={{ fill: 'light-dark(var(--l-f9feff, #f9feff), #1E293B)' }} opacity="0.75" />
        <rect x="186" y="374" width="54" height="6" rx="3" style={{ fill: 'light-dark(var(--l-f9feff, #f9feff), #1E293B)' }} opacity="0.55" />
        <rect x="316" y="346" width="48" height="48" rx="8" fill="url(#sh-accent)" />
      </g>
    </svg>
  )
}
export function Hero() {
  return (
    <main id="landing">
      <nav aria-label="Main">
        <a className="brand" href="#top">
          <img src={emblemUrl} alt="" />
          SafeHouse
        </a>
        <div id="sections" className="sections">
          <a className="jump" href="#workflow">
            Workflow
          </a>
          <a href="#about">About</a>
        </div>
        <div className="actions">
          <span className="private">
            <svg viewBox="0 0 24 24">
              <rect x="5" y="10" width="14" height="11" rx="3" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
            </svg>
            Private workspace
          </span>
          <a className="sign" href="/login">
            Sign in{' '}
            <svg viewBox="0 0 24 24">
              <path d="M5 19 19 5M6 5h13v13" />
            </svg>
          </a>
          <button
            id="menu"
            aria-label="Open navigation"
            aria-expanded="false"
            aria-controls="sections"
          >
            <svg viewBox="0 0 24 24">
              <path d="M3 7h18M3 12h18M3 17h18" />
            </svg>
          </button>
        </div>
      </nav>
      <div className="scene">
        <div className="aura" aria-hidden="true"></div>
        <div className="grid" aria-hidden="true"></div>
        <canvas id="flow" aria-hidden="true"></canvas>

        <section className="intro">
          <h1>
            A home for your
            <br />
            <span>team’s work.</span>
          </h1>
          <p>
            Plan projects, organize sprints, and move work
            <br className="desktop" /> from backlog to done. Together.
          </p>
          <a className="enter" href="/login">
            Enter SafeHouse{' '}
            <svg viewBox="0 0 24 24">
              <path d="M4 12h16m-7-7 7 7-7 7" />
            </svg>
          </a>
        </section>
        <div className="art" aria-hidden="true">
          <div className="assembled">
            <AssembledLogo />
          </div>
          <div
            className="task"
            style={
              {
                '--tint': 'light-dark(var(--l-ebffffed, #ebffffed), #193638ed)',
                '--icon': 'light-dark(var(--l-198560, #198560), #84e4ba)',
                '--status': 'light-dark(var(--l-404f6b, #404f6b), #b8c6da)',
                '--avatar': 'light-dark(var(--l-7963a9, #7963a9), #c8b2ff)',
              } as CSSProperties
            }
          >
            <div className="details">
              <div className="meta">
                <span className="ident">
                  <svg viewBox="0 0 24 24">
                    <path d="M6 4h12v16l-6-4-6 4z" />
                  </svg>
                  SH-128
                </span>
                <div className="priority">
                  <i></i>
                  <i style={{ opacity: 0.25 }}></i>
                  <i style={{ opacity: 0.25 }}></i>
                </div>
              </div>
              <h3>Map the user flow</h3>
              <div className="info">
                <span className="state">
                  <i></i>To Do
                </span>
                <span className="who">AN</span>
              </div>
            </div>
          </div>
          <div
            className="task"
            style={
              {
                '--tint': 'light-dark(var(--l-f9feffed, #f9feffed), #243454ed)',
                '--icon': 'light-dark(var(--l-4072b6, #4072b6), #81b6ff)',
                '--status': 'light-dark(var(--l-4772af, #4772af), #8ebdff)',
                '--avatar': 'light-dark(var(--l-4574a8, #4574a8), #94c6ff)',
              } as CSSProperties
            }
          >
            <div className="details">
              <div className="meta">
                <span className="ident">
                  <svg viewBox="0 0 24 24">
                    <path d="m8 6-6 6 6 6M16 6l6 6-6 6m-2-14-4 16" />
                  </svg>
                  SH-129
                </span>
                <div className="priority">
                  <i></i>
                  <i style={{ opacity: 1 }}></i>
                  <i style={{ opacity: 1 }}></i>
                </div>
              </div>
              <h3>Build the sign-in page</h3>
              <div className="info">
                <span className="state">
                  <i></i>In Progress
                </span>
                <span className="who">RK</span>
              </div>
            </div>
          </div>
          <div
            className="task"
            style={
              {
                '--tint': 'light-dark(var(--l-f9feffed, #f9feffed), #1d3050ed)',
                '--icon': 'light-dark(var(--l-7e5db4, #7e5db4), #c2a1ff)',
                '--status': 'light-dark(var(--l-008961, #008961), #68e6b9)',
                '--avatar': 'light-dark(var(--l-008668, #008668), #81ebc8)',
              } as CSSProperties
            }
          >
            <div className="details">
              <div className="meta">
                <span className="ident">
                  <svg viewBox="0 0 24 24">
                    <path d="m12 2 10 10-10 10L2 12zM8 12l3 3 5-6" />
                  </svg>
                  SH-130
                </span>
                <div className="priority">
                  <i></i>
                  <i style={{ opacity: 1 }}></i>
                  <i style={{ opacity: 0.25 }}></i>
                </div>
              </div>
              <h3>Review the prototype</h3>
              <div className="info">
                <span className="state">
                  <i>
                    <svg viewBox="0 0 24 24">
                      <path d="m5 12 5 5 9-10" />
                    </svg>
                  </i>
                  Done
                </span>
                <span className="who">SK</span>
              </div>
            </div>
          </div>
        </div>
        <section className="outro" hidden>
          <h2>Everything in its place.</h2>
          <a className="enter" href="/login">
            Enter SafeHouse{' '}
            <svg viewBox="0 0 24 24">
              <path d="M4 12h16m-7-7 7 7-7 7" />
            </svg>
          </a>
        </section>
        <div className="foot">
          <button id="motion" aria-label="Pause motion" title="Pause motion">
            <svg viewBox="0 0 24 24">
              <path id="pause" d="M8 6v12m8-12v12" />
            </svg>
          </button>
          <button id="scroll">
            <span>Scroll to assemble</span>
            <svg viewBox="0 0 24 24">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>
      </div>
    </main>
  )
}
