// Placeholder screens for after sign-in: plain pages wired to every backend endpoint,
// to be replaced by the real UI. Reuses the #picker and #demoHeader layout styles.
import { useState, useSyncExternalStore } from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import type { User } from 'firebase/auth'
import { api } from '@/services/api'
import { Account } from './Account'
import { Issues } from './Issues'
import { ProjectList } from './ProjectList'
import { Sprints } from './Sprints'
import { Problem } from './ui'
import './placeholder.css'

function subscribe(fn: () => void) {
  window.addEventListener('hashchange', fn)
  return () => window.removeEventListener('hashchange', fn)
}

function ProjectPage({ id, tab }: { id: string; tab: string }) {
  const project = useQuery({ queryKey: ['project', id], queryFn: () => api.getProject(id) })
  return (
    <>
      <h1>{project.data ? `${project.data.key}: ${project.data.name}` : 'Project'}</h1>
      <Problem error={project.error} />
      <p>{project.data?.description}</p>
      <nav aria-label="Project">
        <a href={`#/p/${id}/issues`} aria-current={tab === 'issues' ? 'page' : undefined}>Issues</a>
        <a href={`#/p/${id}/sprints`} aria-current={tab === 'sprints' ? 'page' : undefined}>Sprints</a>
      </nav>
      {tab === 'sprints' ? <Sprints key={id} projectId={id} /> : <Issues key={id} projectId={id} />}
    </>
  )
}

export function Projects({ ready, signOut, user, signingOut, signOutError }: { ready: boolean; signOut: () => void; user: User; signingOut: boolean; signOutError: string }) {
  // One cache per signed-in session, so the next account never sees this one's data.
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }))
  const hash = useSyncExternalStore(subscribe, () => location.hash)
  const [, id, tab] = hash.match(/^#\/p\/([^/]+)\/(issues|sprints)$/) ?? []
  return (
    <QueryClientProvider client={client}>
      <div id="picker" hidden={!ready}>
        <main className="sh-api">
          {id ? <ProjectPage id={id} tab={tab} /> : hash === '#/account' ? <Account /> : <ProjectList />}
        </main>
      </div>
      <div id="demoHeader" inert={!ready}>
        <nav className="sh-api-nav" aria-label="Main">
          <a href="#/">Projects</a>
          <a href="#/account" title={user.email ?? undefined}>Account</a>
        </nav>
        <button id="replay" type="button" onClick={signOut} disabled={signingOut}>
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
        {signOutError && <small role="alert">{signOutError}</small>}
      </div>
    </QueryClientProvider>
  )
}
