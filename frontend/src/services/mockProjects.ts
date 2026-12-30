import type { Project } from './workspace/types.ts'
export const sample: Project[] = [
  {
    name: 'SafeHouse',
    id: 'demo-SH', key: 'SH', description: 'Plan the workspace, track issues and ship the first release.',
    role: 'Admin',
    sprint: 'Sprint 03', activeSprintId: 'SH-03', plannedSprints:[{id:'SH-04',name:'Sprint 04'}],
    sprintDates: 'Dec 21 - Jan 3', sprintGoal: 'Bring project navigation and sign-in together for the team.',
    team: ['AK', 'RM', 'SK', 'VN', 'AD'],
    i: 0,
  },
  {
    name: 'Orbit',
    id: 'demo-ORB', key: 'ORB', description: 'Map the onboarding journey and measure product adoption.',
    role: 'Member',
    sprint: 'Sprint 08', activeSprintId: 'ORB-08',
    team: ['RM', 'VN', 'AK'],
    i: 1,
  },
  { name: 'Relay', id: 'demo-RLY', plannedSprints:[{id:'RLY-01',name:'Sprint 01'}], key: 'RLY', description: 'Coordinate launch checklists and handoffs across teams.', role: 'Admin', sprint: '', team: ['AK', 'SK', 'AD', 'RM'], i: 2 },
  {
    name: 'Tide',
    id: 'demo-TDE', key: 'TDE', description: 'Collect customer feedback and explore research questions.',
    role: 'Viewer',
    sprint: 'Sprint 02', activeSprintId: 'TDE-02',
    team: ['AD', 'AK', 'VN', 'SK', 'RM', 'ND'],
    i: 3,
  },
]
