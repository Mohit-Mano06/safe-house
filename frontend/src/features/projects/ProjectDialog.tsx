import { useLayoutEffect, useRef, useState } from 'react'
import type { Project } from '@/services/workspace/types'
import { animate } from '@/lib/animation'
import { projectError, suggestKey } from './filter.mjs'

type Props = {
  initials: string
  projects: Project[]
  close: () => void
  add: (p: Project) => void
}
export function ProjectDialog({ projects, close, add, initials }: Props) {
  const [name, setName] = useState('')
  const [manualKey, setManualKey] = useState<string | null>(null)
  const dialog = useRef<HTMLDialogElement>(null),
    [problem, setProblem] = useState('')
  useLayoutEffect(() => {
    const el = dialog.current!
    const opener=document.activeElement
    el.showModal()
    animate(
      el,
      [
        { opacity: 0, transform: 'translateX(34px)' },
        { opacity: 1, transform: 'none' },
      ],
      200,
      'ease-out',
    )
    return () => {
      el.close()
      if(opener instanceof HTMLElement&&opener.isConnected)opener.focus({preventScroll:true})
    }
  }, [])
  return (
    <dialog
      id="projectModal"
      ref={dialog}
      aria-labelledby="modalTitle"
      onCancel={e=>{e.preventDefault();close()}}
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
            <form onChange={() => setProblem('')}
              onSubmit={(e) => {
                e.preventDefault()
                const data = new FormData(e.currentTarget),
                  name = String(data.get('projectName')).trim(),
                  key = String(data.get('projectKey')).trim().toUpperCase()
                const error = projectError(projects, name, key)
                if (error) {
                  setProblem(error)
                  const field=name.length<2||name.length>120?"projectName":"projectKey"
                  e.currentTarget.querySelector<HTMLInputElement>(`input[name="${field}"]`)?.focus()
                  return
                }
                add({ id: 'demo-' + key, name, key, role: 'Admin', description: String(data.get('description')).trim() || null, team: [initials], sprint: '', i: 1 + projects.length % 3 })
              }}
            >
              <label>
                Project name (required)
                <input
                  name="projectName"
                  placeholder="Project name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  minLength={2}
                  maxLength={120}
                  required
                  autoFocus
                />
              </label>
              <label>
                Project key (required)
                <input
                  name="projectKey"
                  placeholder="ABC"
                  value={manualKey ?? suggestKey(name)}
                  onChange={e => setManualKey(e.target.value.toUpperCase())}
                  maxLength={10}
                  required
                  pattern="[A-Za-z][A-Za-z0-9]{1,9}"
                  title="Use 2–10 letters or numbers, starting with a letter"
                />
              </label>
              <small>Start with a letter and use 2–10 letters or numbers. The key is permanent.</small>
              <label>
                Description (optional)
                <textarea name="description" rows={4} maxLength={20000} placeholder="What is this project about?" />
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
