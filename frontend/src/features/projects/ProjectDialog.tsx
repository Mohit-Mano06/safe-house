import { useLayoutEffect, useRef, useState } from 'react'
import type { Project } from '@/services/mockProjects'
import { animate } from '@/lib/animation'
import { projectError } from './filter.mjs'

type Props = {
  projects: Project[]
  close: () => void
  add: (p: Project) => void
}
export function ProjectDialog({ projects, close, add }: Props) {
  const dialog = useRef<HTMLDialogElement>(null),
    [problem, setProblem] = useState('')
  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    animate(
      el,
      [
        { opacity: 0, transform: 'translateY(12px) scale(.98)' },
        { opacity: 1, transform: 'none' },
      ],
      260,
      'ease-out',
    )
    return () => el.close()
  }, [])
  return (
    <dialog
      id="projectModal"
      ref={dialog}
      aria-labelledby="modalTitle"
      onCancel={close}
      onClick={(e) => {
        if (e.target !== dialog.current) return
        const b = e.currentTarget.getBoundingClientRect()
        if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
          close()
      }}
    >
      <button className="dismiss" aria-label="Close" type="button" onClick={close}>
        <svg viewBox="0 0 24 24">
          <path d="M6 6l12 12M6 18 18 6" />
        </svg>
      </button>
      <div id="projectContent">
            <div className="eyeline">Demo workspace</div>
            <h2 id="modalTitle">New project</h2>
            <p>This sample project lasts until you sign out or reload.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const data = new FormData(e.currentTarget),
                  name = String(data.get('projectName')).trim(),
                  key = String(data.get('projectKey')).toUpperCase()
                const error = projectError(projects, name, key)
                if (error) {
                  setProblem(error)
                  return
                }
                add({ name, key, role: 'Admin', team: ['AK'], sprint: '', i: 1 })
              }}
            >
              <label>
                Project name
                <input
                  name="projectName"
                  placeholder="Project name"
                  maxLength={60}
                  required
                  autoFocus
                />
              </label>
              <label>
                Project key
                <input
                  name="projectKey"
                  placeholder="ABC"
                  maxLength={10}
                  required
                  pattern="[A-Za-z][A-Za-z0-9]{0,9}"
                  title="Start with a letter and use up to 10 letters or numbers"
                />
              </label>
              <div id="keyProblem" role="alert" hidden={!problem}>
                {problem}
              </div>
              <div className="project-actions">
                <button type="button" className="plain" onClick={close}>
                  Cancel
                </button>
                <button className="new-project">Create project</button>
              </div>
            </form>
      </div>
    </dialog>
  )
}
