export type Project = {
  name: string
  key: string
  role: 'Admin' | 'Member' | 'Viewer'
  sprint: string
  team: string[]
  i: number
}
export const sample: Project[] = [
  {
    name: 'SafeHouse',
    key: 'SH',
    role: 'Admin',
    sprint: 'Sprint 03',
    team: ['AK', 'RM', 'SK', 'VN', 'AD'],
    i: 0,
  },
  {
    name: 'Orbit',
    key: 'ORB',
    role: 'Member',
    sprint: 'Sprint 08',
    team: ['RM', 'VN', 'AK'],
    i: 1,
  },
  { name: 'Relay', key: 'RLY', role: 'Admin', sprint: '', team: ['AK', 'SK', 'AD', 'RM'], i: 2 },
  {
    name: 'Tide',
    key: 'TDE',
    role: 'Viewer',
    sprint: 'Sprint 02',
    team: ['AD', 'AK', 'VN', 'SK', 'RM', 'ND'],
    i: 3,
  },
]
