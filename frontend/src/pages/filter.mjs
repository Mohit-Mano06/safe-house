export function listProjects(projects, query, sort) {
  const term = query.toLowerCase().trim()
  const items = projects.filter((p) => (p.name + ' ' + p.key).toLowerCase().includes(term))
  if (sort !== 'recent')
    items.sort(
      (a, b) =>
        (sort === 'role' ? a.role.localeCompare(b.role) : 0) || a.name.localeCompare(b.name),
    )
  return items
}
export function projectError(projects, name, key) {
  if (!name.trim()) return 'Enter a project name.'
  if (!/^[a-z][a-z0-9]{0,9}$/i.test(key))
    return 'Start with a letter and use up to 10 letters or numbers.'
  if (projects.some((p) => p.key === key.toUpperCase()))
    return 'That key is taken. Choose a different one.'
  return ''
}
