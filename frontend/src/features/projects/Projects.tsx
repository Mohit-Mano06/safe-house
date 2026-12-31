import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query'
import { demoQuery } from '@/services/workspace/queries'
import { workspaceMessage, WorkspaceError } from '@/services/workspace/types'
import './load.css'
import { useEffect } from 'react'
import { rememberSearch, type SearchRef } from '../workspace/searchRules'
import { Workspace } from '../workspace/Workspace'
import { destination, readLocation } from '../workspace/model.mjs'
import { useState, useRef, useLayoutEffect } from 'react'
import type { Issue, Project, WorkspaceData } from '@/services/workspace/types'
import { animate } from '@/lib/animation'
import { ProjectDialog } from './ProjectDialog'
import { ProjectCard } from './ProjectCard'
import { listProjects, recentKeys } from './filter.mjs'
import type { User } from 'firebase/auth'

const labels = { recent: 'Recent first', alpha: 'Name A–Z', key: 'Project key' }
type Props = { ready: boolean; user: User; signOut: () => void; signingOut: boolean; signOutError: string }

export function Projects(props: Props) {
  return <WorkspaceSession key={props.user.uid} {...props} />
}

function WorkspaceSession(props: Props) {
  const [client] = useState(() => new QueryClient())
  return <QueryClientProvider client={client}><ProjectLoader {...props}/></QueryClientProvider>
}

function ProjectLoader(props: Props) {
  const client = useQueryClient()
  const options = demoQuery(props.user.uid)
  const result = useQuery(options)
  if (result.isPending || result.isError) {
    if (!props.ready) return null
    const denied = result.error instanceof WorkspaceError && [401,403].includes(result.error.status)
    return <div id="picker" className="project-loading">
      {result.isError ? <div className="project-failure" role="alert">
        <h2>{workspaceMessage(result.error)}</h2>
        {!denied && <button className="plain" onClick={()=>void result.refetch()}>Try again</button>}
        <button className="plain" disabled={props.signingOut} onClick={props.signOut}>Sign out</button>
        {props.signOutError && <p>{props.signOutError}</p>}
      </div> : <div role="status" aria-busy="true" aria-label="Loading projects">
        <div className="project-skeleton" aria-hidden="true"><i/><i/><i/></div>
      </div>}
    </div>
  }
  const update = (change: Partial<WorkspaceData>) =>
    client.setQueryData<WorkspaceData>(options.queryKey, old => old && {...old, ...change})
  return <ProjectViews {...props} {...result.data}
    setIssues={issues=>update({issues})} setProjects={projects=>update({projects})} setWorkspace={update}/>
}

function ProjectViews({ ready, signOut, user, signingOut, signOutError, projects, issues, setIssues, setProjects, setWorkspace }:
  Props & WorkspaceData & {setIssues:(items:Issue[])=>void; setProjects:(items:Project[])=>void;setWorkspace:(data:WorkspaceData)=>void}) {
  const [term, setTerm] = useState(''),
    [sort, setSort] = useState('recent')
  const [menu, setMenu] = useState(''),
    [selected, setSelected] = useState<'new' | null>(null)
  const [hash,setHash]=useState(()=>location.hash)
  const [projectArrival,setProjectArrival]=useState(false)
  const backlogFocusRef=useRef<{project:string;sprint:string}|null>(null)
  const navigationGuard=useRef<((run:()=>void)=>void)|null>(null)
  useLayoutEffect(()=>{
    function navigate(){
      const next=location.hash
      if(next===hash)return
      const arrive=()=>setProjectArrival(!readLocation(projects,hash)&&readLocation(projects,next)?.page==='Overview')
      if(!navigationGuard.current){arrive();setHash(next);return}
      // Keep the rendered workspace and URL stable while its editor resolves the draft.
      window.history.replaceState(window.history.state,'',hash||location.pathname+location.search)
      navigationGuard.current(()=>{
        navigationGuard.current=null
        location.hash=next
        arrive()
        setHash(next)
      })
    }
    window.addEventListener('hashchange',navigate)
    return ()=>window.removeEventListener('hashchange',navigate)
  },[hash,projects])
  const route = readLocation(projects, hash)
  const opened = route?.project.key
  const recents=useRef<SearchRef[]>([])
  function remember(ref:SearchRef){recents.current=rememberSearch(recents.current,ref)}
  useEffect(() => {
    if (ready && opened){
      recentKeys(user.uid, opened)
      recents.current=rememberSearch(recents.current,{kind:'project',project:opened})
    }
  }, [ready, opened, user.uid])
  // Freeze picker order during this session so returning preserves its scroll and focus.
  const [history,setHistory] = useState(()=>recentKeys(user.uid))
  const items: Project[] = listProjects(projects, term, sort, history)
  const account = user.displayName?.trim() || user.email || 'SafeHouse user'
  const initials = user.displayName?.trim()
    ? account.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
    : account.slice(0, 2).toUpperCase()
  const picker = useRef<HTMLDivElement>(null),
    header = useRef<HTMLDivElement>(null),
    query = useRef<HTMLInputElement>(null)
  const pickerVisited=useRef(false)
  const pickerReturn=useRef<{key:string;scroll:number}|null>(null)
   useLayoutEffect(() => {
    if (!ready || readLocation(projects, hash)) return
    const root = picker.current!
    if (pickerVisited.current) {
      const last=pickerReturn.current
      if(last){
        root.scrollTop=last.scroll
        const card=Array.from(root.querySelectorAll<HTMLElement>('[data-project-key]')).find(el=>el.dataset.projectKey===last.key)
        ;(card??root.querySelector<HTMLElement>('h1'))?.focus({preventScroll:true})
        pickerReturn.current=null
      }
      return
    }
    pickerVisited.current=true
    root.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
    animate(header.current, [{ opacity: 0 }, { opacity: 1 }], 180)
    root.querySelectorAll('.project-top,.project-card').forEach((el, i) =>
      animate(
        el,
        [
          { opacity: 0, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'none' },
        ],
        220,
        'cubic-bezier(.2,.75,.2,1)',
        Math.min(i, 5) * 32,
      ),
    )
  }, [ready, hash, projects])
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
    setHistory(previous=>[p.key,...previous.filter(key=>key!==p.key)])
    setSelected(null)
    pickerReturn.current={key:p.key,scroll:0}
    location.hash = destination(p, 'Overview')
  }
  if (ready && route) return (
    <Workspace projectArrival={projectArrival} rememberSearch={remember} readSearchHistory={()=>recents.current} navigationGuard={navigationGuard} backlogFocusRef={backlogFocusRef} key={hash} {...route} projects={projects} issues={issues} update={setIssues} updateProjects={setProjects} updateWorkspace={setWorkspace}
      uid={user.uid} account={user.email || account} initials={initials} signOut={signOut}
      signingOut={signingOut} error={signOutError} />
  )
  return (
    <>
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
                  placeholder="Search by name or key"
                  autoComplete="off"
                  value={term}
                  onChange={(e) => {
                    setTerm(e.target.value)
                  }}
                />
              </label>
              <div className="sort-box">
                <button
                  id="sortProjects"
                  aria-label={'Sort projects: ' + labels[sort as keyof typeof labels]}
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
                        if(key==='recent')setHistory(recentKeys(user.uid))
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
              <ProjectCard key={p.key} project={p} open={() => {
                pickerReturn.current={key:p.key,scroll:picker.current?.scrollTop??0}
                location.hash = destination(p, 'Overview')
              }} />
            ))}
          </div>
          {!items.length && (
            <div id="emptyProjects">
              <h2>{term.trim() ? 'No projects found' : 'Create your first project'}</h2>
              {term.trim() && <>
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
              </>}
            </div>
          )}
          <div id="projectMessage" role="status">
            {term.trim() && items.length
              ? items.length + ' matching project' + (items.length === 1 ? '' : 's')
              : hash && hash !== '#/' ? 'Project or page unavailable. Choose an accessible project.' : ''}
          </div>
        </div>
      </div>
      <div id="demoHeader" ref={header} inert={!ready}>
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
          <small className="account-email" title={user.email || account}>{user.email || account}</small>
          <button id="replay" type="button" onClick={signOut} disabled={signingOut}>
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
          {signOutError && <small role="alert">{signOutError}</small>}
        </div>
      </div>
      {selected && (
        <ProjectDialog
          initials={initials}
          close={() => setSelected(null)}
          projects={projects}
          add={add}
        />
      )}
    </>
  )
}
