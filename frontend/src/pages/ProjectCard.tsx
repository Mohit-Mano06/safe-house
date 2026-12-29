import type { Project } from './mockProjects'
import { Mark, Weave } from './Artwork'
import { people, tint } from './artworkTheme'
import { reduced } from './animation'
export function ProjectCard({ project: p, open }: { project: Project; open: () => void }) {
  return (
    <button
      type="button"
      className="project-card"
      style={tint(p.i)}
      onClick={open}
      onPointerMove={(e) => {
        if (reduced() || e.pointerType !== 'mouse') return
        const el = e.currentTarget,
          r = el.getBoundingClientRect()
        el.style.setProperty('--px', e.clientX - r.left + 'px')
        el.style.setProperty('--py', e.clientY - r.top + 'px')
      }}
    >
      <Weave i={p.i} />
      <span className="project-id">
        <Mark i={p.i} />
        <small>{p.key}</small>
      </span>
      <span className="pc-name">{p.name}</span>
      <span className="project-meta">
        {p.role}
        <i />
        {p.team.length} member{p.team.length === 1 ? '' : 's'}
      </span>
      <span className="pc-end">
        <span className={'sprint ' + (p.sprint ? '' : 'idle')}>
          {p.sprint || 'No active sprint'}
        </span>
        <span className="team" aria-hidden="true">
          {p.team.slice(0, 3).map((m, i) => (
            <span
              key={m}
              className="person"
              style={{ '--tone': people[(i + p.i) % 5] } as React.CSSProperties}
            >
              {m}
            </span>
          ))}
          {p.team.length > 3 && (
            <span className="person" style={{ '--tone': '#ccd4e6' } as React.CSSProperties}>
              +{p.team.length - 3}
            </span>
          )}
        </span>
        <span className="forward">
          <svg viewBox="0 0 24 24">
            <path d="M5 12h14m-6-6 6 6-6 6" />
          </svg>
        </span>
      </span>
    </button>
  )
}
