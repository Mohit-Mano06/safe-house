import { sample } from '../mockProjects.ts'
import { seed } from '../../features/workspace/model.mjs'
import type { ProjectReader, WorkspaceData } from './types.ts'

const demo: ProjectReader = {
  async projects() { return structuredClone(sample) },
}
export async function demoWorkspace(signal?: AbortSignal): Promise<WorkspaceData> {
  signal?.throwIfAborted()
  const projects = await demo.projects(signal)
  signal?.throwIfAborted()
  return { projects, issues: seed(projects) }
}
