import type {Project} from '../../services/workspace/types.ts'
import {activeId} from './model.mjs'

// Only unambiguous, nonhistorical planned records can be scheduling targets.
export function availablePlannedSprints(project:Project){
  const active=activeId(project)
  const closed=new Set((project.completedSprints??[]).filter(s=>s.status==='completed').map(s=>s.id))
  const planned=project.plannedSprints??[]
  const counts=new Map<string,number>()
  for(const s of planned)counts.set(s.id,(counts.get(s.id)??0)+1)
  return planned.filter(s=>s.id&&s.id!==active&&!closed.has(s.id)&&counts.get(s.id)===1)
}
