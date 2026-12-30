import { api } from '@/services/api'
import { ActionForm, PagedList } from './ui'

export function ProjectList() {
  return (
    <>
      <h1>Projects</h1>
      <PagedList name={['projects']} load={api.listProjects} row={project => (
        <><a href={`#/p/${project.id}/issues`}>{project.key}: {project.name}</a> {project.description}</>
      )} />
      <h2>New project</h2>
      <ActionForm label="Create project" clear submit={api.createProject}>
        <label>Name<input name="name" required minLength={2} maxLength={150} /></label>
        <label>Key<input name="key" required minLength={2} maxLength={20} pattern="[A-Z][A-Z0-9]*" title="Capital letters and numbers, starting with a letter" /></label>
        <label>Description<textarea name="description" /></label>
      </ActionForm>
    </>
  )
}
