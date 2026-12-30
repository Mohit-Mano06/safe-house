import { sample } from '../mockProjects.ts'
import { seed } from '../../features/workspace/model.mjs'
import type { Issue, ProjectReader, WorkspaceData } from './types.ts'

const demo: ProjectReader = {
  async projects() { return structuredClone(sample) },
}
export async function demoWorkspace(signal?: AbortSignal): Promise<WorkspaceData> {
  signal?.throwIfAborted()
  const projects = await demo.projects(signal)
  signal?.throwIfAborted()
  const issues:Issue[]=seed(projects)
  const extra:Issue[] = [
    {id:'SH-123', title:'Keep filters when switching views',type:'Challenge',owner:'AK',priority:'High',storyPoints:5},
    {id:'SH-122', title:'Restore saved filters on return',type:'Quest',parentId:'SH-123',owner:'RM',priority:'Medium',storyPoints:2},
    {id:'SH-121', title:'Define keyboard navigation for issue lists',type:'Mission',owner:'SK',priority:'High',storyPoints:3},
    {id:'SH-120', title:'Improve empty project guidance',type:'Challenge',owner:'Unassigned',priority:'Low',storyPoints:0},
    {id:'SH-119', title:'Check sidebar contrast in dark mode',type:'Spike',owner:'AD',priority:'Medium',status:'In Progress'},
    {id:'SH-118', title:'Document project access roles',type:'Mission',owner:'VN',priority:'Low',status:'Done'},
    {id:'SH-117', title:'Add saved views to navigation',type:'Mission',owner:'AK',priority:'Medium',storyPoints:5,sprintId:'SH-04'},
    {id:'SH-116', title:'Verify reset behaviour',type:'Quest',owner:'AK',priority:'Medium',status:'Done',parentId:'SH-123'},
    {id:'TDE-4',title:'Compare feedback themes',type:'Mission',owner:'AD',priority:'Medium',project:'TDE'}
  ].map(row=>({project:'SH',status:'To Do',notes:'',sprintId:null,...row}))
  return { projects, issues: [...issues,...extra] }
}
