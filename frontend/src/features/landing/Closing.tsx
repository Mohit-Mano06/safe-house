import emblemUrl from '@/assets/logo.svg?inline'
export function Closing() {
  return (
    <div id="closing">
      <section id="about" aria-labelledby="storyTitle">
        <div className="story">
          <div className="copy">
            <div className="kicker">
              <i></i>About SafeHouse
            </div>
            <h2 id="storyTitle">
              <span>Built for our team.</span> <span>Shaped by how</span> <span>we work.</span>
            </h2>
            <p>
              When we plan a sprint, we want to know what matters next, who’s working on it, and
              what’s already done.
            </p>
            <p>
              SafeHouse keeps those answers in one private workspace, from the first idea in our
              backlog to the last task we close together.
            </p>
          </div>
          <div className="blueprint">
            <div className="guides">
              <i></i>
              <i></i>
              <i></i>
              <i></i>
            </div>
            <img className="fallback" src={emblemUrl} alt="" />
            <canvas id="dots" aria-hidden="true"></canvas>
            <button id="revealAgain">
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M4 4v7h7M4 11a8 8 0 1 1 2 7" />
              </svg>
              Replay logo
            </button>
          </div>
        </div>
      </section>
      <section id="invite" aria-labelledby="callTitle">
        <div className="horizon" aria-hidden="true">
          <div className="light"></div>
          <div className="curve"></div>
        </div>
        <div className="invitation">
          <h2 id="callTitle">Let’s get to work.</h2>
          <p>Sign in with your approved team account.</p>
          <a className="enter" href="/login">
            Enter SafeHouse{' '}
            <svg viewBox="0 0 24 24">
              <path d="M4 12h16m-7-7 7 7-7 7" />
            </svg>
          </a>
        </div>
      </section>
      <footer>
        <div className="base">
          <a className="brand" href="#top">
            <img src={emblemUrl} alt="" />
            SafeHouse
          </a>
          <div className="links">
            <a href="#workflow">Workflow</a>
            <a href="#about">About</a>
            <a href="/login">Sign in</a>
          </div>
          <button id="topAgain">
            Back to top{' '}
            <svg viewBox="0 0 24 24">
              <path d="M12 20V4m-7 7 7-7 7 7" />
            </svg>
          </button>
        </div>
      </footer>
    </div>
  )
}
