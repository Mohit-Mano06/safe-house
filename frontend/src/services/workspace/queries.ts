import { queryOptions } from '@tanstack/react-query'
import { demoWorkspace } from './demo.ts'
import { workspaceKey, WorkspaceError } from './types.ts'
import type { createWorkspaceApi } from './api.ts'

// Keep edits in the current authenticated session only. Never refetch demo seeds on focus.
export const demoQuery = (uid: string) => queryOptions({
  queryKey: workspaceKey('demo',uid,'snapshot'),
  queryFn: ({signal}) => demoWorkspace(signal),
  staleTime: Infinity, gcTime: 0, retry: false, networkMode: 'always',
})

export function retryRead(count: number, error: Error) {
  return count < 1 && (error instanceof TypeError ||
    error.name === 'TimeoutError' ||
    (error instanceof WorkspaceError && [500,503].includes(error.status)))
}

// Prepared for the live integration stage. No automatic switch or fallback to demo.
export function apiQueries(api: ReturnType<typeof createWorkspaceApi>, uid: string) {
  const defaults = {staleTime: 30_000, retry: retryRead}
  return {
    profile: queryOptions({...defaults, queryKey:workspaceKey('api',uid,'profile'),
      queryFn:({signal})=>api.profile(signal)}),
    projects: queryOptions({...defaults, queryKey:workspaceKey('api',uid,'projects'),
      queryFn:({signal})=>api.projects(signal)}),
    overview: (id: string, userId: string) => queryOptions({...defaults,
      queryKey:[...workspaceKey('api',uid,'overview',id),userId],
      queryFn:({signal})=>api.overview(id,userId,signal)}),
  }
}
