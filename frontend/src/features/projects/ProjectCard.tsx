import type { Project } from '@/services/workspace/types'
import { Mark, Weave } from './Artwork'
import { tint } from './artworkTheme'
import { ArrowUpRight } from 'lucide-react'
export function ProjectCard({ project: p, open }: { project: Project; open: () => void }) {
  return (
    <button
      type="button"
      className="project-card"
      data-project-key={p.key}
      style={tint(p.i)}
      onClick={open}
      title={p.name}
    >
      <Weave i={p.i} />
      <span className="project-id">
        <Mark i={p.i} />
        <small>{p.key}</small>
      </span>
      <span className="pc-name">{p.name}</span>
      {p.description && <span className="pc-description">{p.description}</span>}
      <span className="pc-end">
        {p.role && <span className="pc-role">{p.role}</span>}
        <span className="forward"><ArrowUpRight aria-hidden="true" /></span>
      </span>
    </button>
  )
}
