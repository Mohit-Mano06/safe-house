import { api, sprintStatuses, type Sprint } from '@/services/api'
import { ActionForm, PagedList, Select, type Fields } from './ui'

const dates = (fields: Fields) => ({
  ...fields,
  start_date: fields.start_date && new Date(fields.start_date).toISOString(),
  end_date: fields.end_date && new Date(fields.end_date).toISOString(),
})

// datetime-local wants local time without a zone.
function local(iso: string | null | undefined) {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

const inputs = (sprint?: Sprint) => (
  <>
    <label>Name<input name="name" required minLength={2} maxLength={150} defaultValue={sprint?.name} /></label>
    <label>Goal<textarea name="goal" defaultValue={sprint?.goal ?? ''} /></label>
    <label>Starts<input name="start_date" type="datetime-local" defaultValue={local(sprint?.start_date)} /></label>
    <label>Ends<input name="end_date" type="datetime-local" defaultValue={local(sprint?.end_date)} /></label>
  </>
)

export function Sprints({ projectId }: { projectId: string }) {
  return (
    <>
      <h2>Sprints</h2>
      <PagedList name={['sprints', projectId]} load={offset => api.listSprints(projectId, offset)} row={sprint => (
        <details>
          <summary>{sprint.name} ({sprint.status})</summary>
          <ActionForm label="Save sprint" submit={values => api.updateSprint(sprint.id, dates(values))}>
            {inputs(sprint)}
            <Select label="Status" name="status" value={sprint.status} options={sprintStatuses} />
          </ActionForm>
        </details>
      )} />
      <h2>New sprint</h2>
      <ActionForm label="Create sprint" clear submit={values => api.createSprint(projectId, dates(values))}>{inputs()}</ActionForm>
    </>
  )
}
