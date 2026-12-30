import {hasProjectAccess} from '../../services/workspace/types.ts'
export function listProjects(projects, query, sort, history = []) {
  const term = query.toLowerCase().trim()
  const items = projects.filter((p) => hasProjectAccess(p) && (p.name + ' ' + p.key).toLowerCase().includes(term))
  if (sort === 'recent') {
    const rank = new Map(history.map((key, index) => [key, index]))
    items.sort((a, b) => (rank.get(a.key) ?? history.length) - (rank.get(b.key) ?? history.length))
  } else if (sort === 'key') items.sort((a, b) => a.key.localeCompare(b.key))
  else
    items.sort(
      (a, b) =>
        (sort === 'role' ? a.role.localeCompare(b.role) : 0) || a.name.localeCompare(b.name),
    )
  return items
}
export function projectError(projects, name, key) {
  if (name.trim().length < 2 || name.trim().length > 120) return 'Use 2 to 120 characters for the project name.'
  if (!/^[a-z][a-z0-9]{1,9}$/i.test(key))
    return 'Use 2 to 10 letters or numbers, starting with a letter.'
  if (projects.some((p) => p.key === key.toUpperCase()))
    return 'That key is taken. Choose a different one.'
  return ''
}

export function suggestKey(name) {
  const words = name.replace(/([a-z])([A-Z])/g, '$1 $2').toUpperCase()
    .replace(/^[^A-Z]+/, '').split(/[^A-Z0-9]+/).filter(Boolean)
  return (words.length > 1 ? words.map(word => word[0]).join('') : (words[0] || '').slice(0, 3)).slice(0, 10)
}

export function recentKeys(uid, opened = '') {
  const storageKey = 'safehouse:recent:' + uid
  let keys = []
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]')
    if (Array.isArray(saved)) keys = saved.filter(key => typeof key === 'string')
    if (opened) {
      keys = [opened, ...keys.filter(key => key !== opened)].slice(0, 50)
      localStorage.setItem(storageKey, JSON.stringify(keys))
    }
  } catch {
    // Storage can be disabled. Project access never depends on this preference.
  }
  return keys
}
