import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, issueStatuses, issueTypes, priorities, type Body, type Issue } from '@/services/api'
import { ActionForm, PagedList, Problem, Select, type Fields } from './ui'

const points = (fields: Fields): Body => ({ ...fields, story_points: fields.story_points && Number(fields.story_points) })

export function Issues({ projectId }: { projectId: string }) {
  const client = useQueryClient()
  const me = useQuery({ queryKey: ['me'], queryFn: api.authMe })
  // shortcut: dropdowns offer the first 100 sprints and issues; add search when a project outgrows that.
  const sprints = useQuery({ queryKey: ['sprint-options', projectId], queryFn: () => api.listSprints(projectId, 0, 100) })
  const parents = useQuery({ queryKey: ['parent-options', projectId], queryFn: () => api.listIssues(projectId, 0, 100) })
  const remove = useMutation({ mutationFn: api.deleteIssue, onSuccess: () => client.invalidateQueries() })

  // Fields shared by create and edit. There is no members endpoint yet, so you can only assign yourself.
  const fields = (issue?: Issue) => (
    <>
      <label>Title<input name="title" required maxLength={255} defaultValue={issue?.title} /></label>
      <label>Description<textarea name="description" defaultValue={issue?.description ?? ''} /></label>
      <Select label="Priority" name="priority" value={issue?.priority ?? 'medium'} options={priorities} />
      <label>Story points<input name="story_points" type="number" min={0} step={1} defaultValue={issue?.story_points ?? ''} /></label>
      <Select label="Sprint" name="sprint_id" value={issue?.sprint_id}
        options={[['', 'Backlog (no sprint)'], ...(sprints.data ?? []).map(s => [s.id, s.name] as const)]} />
      <Select label="Assignee" name="assignee_id" value={issue?.assignee_id}
        options={[['', 'Unassigned'],
          ...(me.data ? [[me.data.id, 'Me'] as const] : []),
          ...(issue?.assignee_id && issue.assignee_id !== me.data?.id ? [[issue.assignee_id, issue.assignee_id] as const] : [])]} />
    </>
  )
  // Editing waits for the options, so saving cannot silently clear a sprint or assignee.
  const ready = me.data && sprints.data

  return (
    <>
      <h2>Issues</h2>
      <Problem error={me.error ?? sprints.error ?? parents.error ?? remove.error} />
      <PagedList name={['issues', projectId]} load={offset => api.listIssues(projectId, offset)} row={issue => (
        <details>
          <summary>{issue.title} ({issue.issue_type}, {issue.status}, {issue.priority})</summary>
          {ready && <ActionForm label="Save issue" submit={values => api.updateIssue(issue.id, points(values))}>
            {fields(issue)}
            <Select label="Status" name="status" value={issue.status} options={issueStatuses} />
          </ActionForm>}
          <button type="button" disabled={remove.isPending}
            onClick={() => { if (confirm(`Delete "${issue.title}"?`)) remove.mutate(issue.id) }}>Delete issue</button>
        </details>
      )} />
      <h2>New issue</h2>
      <ActionForm label="Create issue" clear submit={values => api.createIssue(projectId, points(values))}>
        <Select label="Type" name="issue_type" value="challenge" options={issueTypes} />
        {fields()}
        <Select label="Parent issue" name="parent_id"
          options={[['', 'None'], ...(parents.data ?? []).map(i => [i.id, i.title] as const)]} />
      </ActionForm>
    </>
  )
}
