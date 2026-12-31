import {hasProjectAccess} from '../../services/workspace/types.ts'
export const stages = ['To Do', 'In Progress', 'Done']
export const pages = ['My work','Overview','Board','Backlog','Issues','Sprints','Members','Settings']
export function destination(project, page = project.sprint ? 'Board' : 'Backlog') {
  return '#/' + project.key + '/' + page.toLowerCase().replace(' ','-')
}
const sprintScopes = ['sprint-todo','sprint-in-progress','sprint-done']
export function scopedDestination(project, scope) {
  return destination(project, scope === 'project-open' ? 'My work' : 'Issues') + '?scope=' + scope
}
export function scopeStatus(scope) {
  return stages[sprintScopes.indexOf(scope)] ?? null
}
export function readLocation(projects, hash) {
  const [path, query, ...extra] = hash.split('?')
  const project = projects.find(p => hasProjectAccess(p) && path.startsWith('#/' + p.key + '/'))
  const page = project && pages.find(name => destination(project,name) === path)
  if (!page || extra.length) return null
  if (query === undefined) return { project, page }
  const scope = query.startsWith('scope=') ? query.slice(6) : ''
  if (page === 'My work' && scope === 'project-open') return { project, page, scope }
  if (page === 'Issues' && sprintScopes.includes(scope) && activeId(project)) return { project, page, scope }
  return null
}
const titles = {
  SH: ['Design issue detail panel','Add filters to backlog','Define project roles','Build workspace sidebar','Connect project list API','Map sprint transitions','Enable Google sign-in','Create project picker','Polish landing page','Explore keyboard shortcuts','Plan the next release'],
  ORB: ['Map onboarding journey','Test welcome flow','Set up event tracking','Publish release notes'],
  RLY: ['Plan launch checklist','Review handoff notes'],
  TDE: ['Outline research goals','Gather customer feedback','Share findings']
}
export function seed(projects) {
  return projects.flatMap(p => (titles[p.key] ?? []).map((title,i) => ({
    project:p.key, id:p.key+'-'+(p.key==='SH'?134-i:i+1), title,
    type:['Mission','Challenge','Spike','Challenge','Quest','Mission','Challenge','Challenge','Quest','Spike','Chapter'][i],
    owner:p.team[[0,1,2,0,3,2,1,0,4,1,2][i]%p.team.length],
    priority:['High','Medium','Low','High','Medium','Medium','High','Low','Medium','Low','High'][i],
    status:!p.sprint || i>=9 ? 'To Do' : stages[p.key==='SH'?Math.floor(i/3):i%3],
    sprintId:p.sprint && i<9 ? activeId(p) : null,
    parentId:p.key==='SH' && i===4 ? 'SH-131' : p.key==='SH' && i===8 ? 'SH-127' : null,
    storyPoints:[3,5,null,3,2,0,5,2,1][i] ?? null,
    notes:''
  })))
}
// Demo projects created before explicit IDs use a stable project-local identifier.
export function activeId(p) { return p.sprint ? p.activeSprintId ?? (!p.id||p.id.startsWith('demo-')?p.key+'-active':null) : null }
export function boardIssues(project,items) {
  const id=activeId(project)
  return id ? items.filter(i=>i.project===project.key && i.sprintId===id && i.type!=='Chapter') : []
}

export function visibleIssues(items, key, page, search, owner, type, assignee = 'AK', project = {key,sprint:'active'}) {
  return (page==='Board'?boardIssues(project,items):items).filter(i => (page==='My work' ? i.owner===assignee : i.project===key)
    && (page!=='Backlog'||i.sprintId==null)
    && (!owner||i.owner===owner) && (!type||i.type===type)
    && (i.id+' '+i.title).toLowerCase().includes(search.trim().toLowerCase()))
}
export function nextId(items,key) {
  const prefix=key+'-'
  const max=items.reduce((highest,i)=>{
    if(i.project!==key||!i.id.startsWith(prefix))return highest
    const suffix=i.id.slice(prefix.length)
    const value=/^\d+$/.test(suffix)?Number(suffix):0
    return Number.isSafeInteger(value)?Math.max(highest,value):highest
  },0)
  if(max===Number.MAX_SAFE_INTEGER)throw Error('Issue key range exhausted.')
  return prefix+(max+1)
}


export function overviewSummary(project, items, assignee, complete = true) {
  const projectIssues = items.filter(issue => issue.project === project.key)
  const mine = projectIssues.filter(issue => issue.owner === assignee && issue.status !== 'Done')
  const priority = {High: 0, Medium: 1, Low: 2}
  mine.sort((a,b) => (priority[a.priority] ?? 3) - (priority[b.priority] ?? 3))
  const active = Boolean(project.sprint)
  const scoped = boardIssues(project,projectIssues)
  const available = complete && scoped.every(issue => stages.includes(issue.status))
  const counts = available && active ? stages.map(status => scoped.filter(issue => issue.status === status).length) : null
  const total = counts ? counts.reduce((sum,count) => sum + count,0) : null
  const percent = total ? Math.round(100 * counts[2] / total) : null
  return {active,counts,total,percent,backlog:complete ? projectIssues.filter(issue => issue.sprintId == null && issue.status!=='Done' && issue.type!=='Chapter').length : null,mine,complete}
}
