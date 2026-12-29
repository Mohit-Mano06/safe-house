import { useEffect, useState, useRef } from 'react'
import { examples } from './examples'
import { reduced } from './animation'

function Example({
  index,
  saved,
  toggle,
}: {
  index: number
  saved: boolean
  toggle: (el: HTMLElement) => void
}) {
  const item = examples[index],
    timer = useRef(0)
  const [hover, setHover] = useState(false)
  useEffect(() => () => clearTimeout(timer.current), [])
  function leave() {
    clearTimeout(timer.current)
    setHover(false)
  }
  return (
    <article
      className={['demo', item.name, saved || hover ? 'active' : '', saved ? 'saved' : ''].join(
        ' ',
      )}
      onPointerMove={(e) => {
        if (reduced() || e.pointerType !== 'mouse') return
        const el = e.currentTarget,
          rect = el.getBoundingClientRect()
        el.style.setProperty('--px', e.clientX - rect.left + 'px')
        el.style.setProperty('--py', e.clientY - rect.top + 'px')
      }}
    >
      <div className="demoHead">
        <span aria-hidden="true">
          0{index + 1}
          <svg viewBox="0 0 24 24">
            <path d="m4 12 5 5L20 6" />
          </svg>
        </span>
        <h3>{item.title}</h3>
      </div>
      <p>{item.copy}</p>
      <div
        className="example"
        aria-hidden="true"
        onPointerEnter={(e) => {
          if (!saved && !reduced() && e.pointerType === 'mouse')
            timer.current = window.setTimeout(() => setHover(true), 230)
        }}
        onPointerLeave={leave}
      >
        {item.body}
      </div>
      <button
        onClick={(e) => {
          leave()
          toggle(e.currentTarget.closest('article')!)
        }}
      >
        {saved ? (
          <svg viewBox="0 0 24 24">
            <path d="M4 5v6h6M4 11a8 8 0 1 1 2 7" />
          </svg>
        ) : (
          item.icon
        )}
        <span>{saved ? item.back : item.go}</span>
      </button>
      {index < 2 && (
        <div aria-hidden="true" className="linkWire">
          <b />
          <i />
        </div>
      )}
    </article>
  )
}

export function Workflow() {
  const [steps, setSteps] = useState([false, false, false]),
    [notice, setNotice] = useState('')
  return (
    <section
      id="workflow"
      className={steps.every(Boolean) ? 'complete' : ''}
      aria-labelledby="flowTitle"
    >
      <div className="wrap">
        <header className="flowTitle">
          <h2 id="flowTitle">
            Plan. Organize. <span>Deliver.</span>
          </h2>
          <p>Follow a single task from the backlog to Done.</p>
        </header>
        <div className="panels">
          {examples.map((item, index) => (
            <Example
              key={item.name}
              index={index}
              saved={steps[index]}
              toggle={(el) => {
                const next = steps.map((v, i) => (index === i ? !v : v))
                setSteps(next)
                setNotice(
                  (next[index] ? item.result : 'Example reset.') +
                    (next.every(Boolean) ? ' All three steps complete.' : ''),
                )
                requestAnimationFrame(() =>
                  el.dispatchEvent(
                    new CustomEvent('stage-change', {
                      bubbles: true,
                      detail: next[index] ? el : null,
                    }),
                  ),
                )
              }}
            />
          ))}
        </div>
        <span role="status" className="sr" id="announcement">
          {notice}
        </span>
      </div>
    </section>
  )
}
