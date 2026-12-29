import { useState, useRef, useLayoutEffect } from 'react'
import { sample, type Project } from './mockProjects'
import { animate } from './animation'
import { ProjectDialog } from './ProjectDialog'
import { ProjectCard } from './ProjectCard'
import { listProjects } from './filter.mjs'
import { navigate } from './navigation'

const labels = { recent: 'Recent first', alpha: 'Name A–Z', role: 'My role' }
export function Projects() {
  const ready = true
  const signOut = () => navigate('/login', true)
  const [projects, setProjects] = useState(sample),
    [term, setTerm] = useState(''),
    [sort, setSort] = useState('recent')
  const [menu, setMenu] = useState(''),
    [selected, setSelected] = useState<Project | 'new' | null>(null),
    [notice, setNotice] = useState('')
  const items: Project[] = listProjects(projects, term, sort)
  const initials = 'DU'
  const picker = useRef<HTMLDivElement>(null),
    header = useRef<HTMLDivElement>(null),
    query = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    animate(header.current, [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], 850)
  }, [])
  useLayoutEffect(() => {
    if (!ready) return
    const root = picker.current!
    root.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    animate(root, [{ opacity: 0 }, { opacity: 1 }], 420)
    root.querySelectorAll('.project-top,.project-card').forEach((el, i) =>
      animate(
        el,
        [
          { opacity: 0, transform: 'translateY(16px)' },
          { opacity: 1, transform: 'none' },
        ],
        520,
        'cubic-bezier(.2,.7,.25,1)',
        60 * i,
      ),
    )
  }, [ready])
  useLayoutEffect(() => {
    function outside(e: Event) {
      if (e.target instanceof Element && !e.target.closest('.sort-box,#userButton,#userMenu'))
        setMenu('')
    }
    function dismiss(e: KeyboardEvent) {
      if (e.key === 'Escape' && menu) {
        document.getElementById(menu === 'sort' ? 'sortProjects' : 'userButton')?.focus()
        setMenu('')
      }
    }
    document.addEventListener('click', outside)
    document.addEventListener('keydown', dismiss)
    return () => {
      document.removeEventListener('click', outside)
      document.removeEventListener('keydown', dismiss)
    }
  }, [menu])
  function add(p: Project) {
    setProjects([p, ...projects])
    setTerm('')
    setSort('recent')
    setSelected(null)
    setNotice(p.name + ' was added to this demo.')
    requestAnimationFrame(() =>
      picker.current?.querySelector<HTMLButtonElement>('.project-card')?.focus(),
    )
  }
  return (
    <div id="authShell">
      <div id="picker" ref={picker} hidden={!ready}>
        <div className="project-wrap">
          <div className="project-top">
            <div>
              <div className="eyeline">Workspace</div>
              <h1 tabIndex={-1} id="projectTitle">
                Your projects
              </h1>
            </div>
            <div className="project-tools">
              <label className="search-box">
                <svg viewBox="0 0 24 24">
                  <circle cx="10" cy="10" r="7" />
                  <path d="m16 16 5 5" />
                </svg>
                <input
                  id="projectQuery"
                  ref={query}
                  type="search"
                  aria-label="Search projects"
                  placeholder="Search projects"
                  autoComplete="off"
                  value={term}
                  onChange={(e) => {
                    setTerm(e.target.value)
                    setNotice('')
                  }}
                />
              </label>
              <div className="sort-box">
                <button
                  id="sortProjects"
                  aria-label="Sort projects"
                  aria-expanded={menu === 'sort'}
                  aria-controls="projectOrder"
                  onClick={() => setMenu(menu === 'sort' ? '' : 'sort')}
                >
                  <svg viewBox="0 0 24 24">
                    <path d="M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4" />
                  </svg>
                </button>
                <div id="projectOrder" className="pop" hidden={menu !== 'sort'}>
                  <small>Sort by</small>
                  {Object.entries(labels).map(([key, label]) => (
                    <button
                      key={key}
                      aria-pressed={sort === key}
                      onClick={() => {
                        setSort(key)
                        setMenu('')
                        document.getElementById('sortProjects')?.focus()
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <button className="new-project" id="newProject" onClick={() => setSelected('new')}>
                <svg viewBox="0 0 24 24">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                New project
              </button>
            </div>
          </div>
          <div id="projectGrid" aria-labelledby="projectTitle">
            {items.map((p) => (
              <ProjectCard key={p.key} project={p} open={() => setSelected(p)} />
            ))}
          </div>
          {!items.length && (
            <div id="emptyProjects">
              <h2>No projects found</h2>
              <p>Try another name or project key.</p>
              <button
                className="plain"
                id="clearQuery"
                onClick={() => {
                  setTerm('')
                  query.current?.focus()
                }}
              >
                Clear search
              </button>
            </div>
          )}
          <div id="projectMessage" role="status">
            {term.trim() && items.length
              ? items.length + ' matching project' + (items.length === 1 ? '' : 's')
              : notice}
          </div>
        </div>
      </div>
      <div id="demoHeader" ref={header} inert={!ready}>
        <a className="project-brand" href="/"><img width="48" src="/safehouse-logo.svg" alt="" />SafeHouse</a>
        <span className="demo-tag">Demo workspace</span>
        <button
          id="userButton"
          aria-label="Account menu"
          aria-expanded={menu === 'account'}
          aria-controls="userMenu"
          onClick={() => setMenu(menu === 'account' ? '' : 'account')}
        >
          <span>{initials}</span>
          <svg viewBox="0 0 24 24">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <div id="userMenu" className="pop" hidden={menu !== 'account'}>
          <small className="account-email" >Sample account</small>
          <button id="replay" type="button" onClick={signOut}>
            Exit preview
          </button>

        </div>
      </div>
      {selected && (
        <ProjectDialog
          selected={selected}
          close={() => setSelected(null)}
          projects={projects}
          add={add}
        />
      )}
    </div>
  )
}
