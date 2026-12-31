import {Bookmark, FlaskConical, GitBranch, Library, SquareCheck, type LucideIcon} from 'lucide-react'
import type {ApiIssue} from '@/services/workspace/types'

const kinds: Record<ApiIssue['type'], {icon: LucideIcon; label: string}> = {
  Chapter: {icon: Library, label: 'Top-level group'},
  Mission: {icon: Bookmark, label: 'User story'},
  Challenge: {icon: SquareCheck, label: 'Task'},
  Quest: {icon: GitBranch, label: 'Subtask'},
  Spike: {icon: FlaskConical, label: 'Investigation'},
}

export function IssueGlyph({type, labeled = false, describe = false}: {
  type: string
  labeled?: boolean
  describe?: boolean
}) {
  if (!Object.hasOwn(kinds, type)) return null
  const {icon: Icon, label} = kinds[type as ApiIssue['type']]
  return <>
    <Icon className={'issue-glyph ws-' + type} aria-label={labeled ? type : undefined} aria-hidden={!labeled}/>
    {describe && <span className="choice-value">{type}<small>{label}</small></span>}
  </>
}

export function IssuePriority({value, barsOnly = false}: {value: string; barsOnly?: boolean}) {
  const level = ['Low', 'Medium', 'High'].indexOf(value) + 1
  return <span className="issue-priority" data-priority={value}>
    <span className="ws-level" aria-hidden="true">
      {[1, 2, 3].map(n => <i key={n} style={{height: 3*n+2, opacity: n > level ? .22 : 1}}/>)}
    </span>
    {!barsOnly && value}
  </span>
}
