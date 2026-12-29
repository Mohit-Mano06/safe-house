// Filled surfaces and ink share a single 24px grid.
const glyphs: Record<string, [string, string]> = {
  'My work': ['M3 13h5l2 3h4l2-3h5v5q0 2-2 2H5q-2 0-2-2Z','M3 13l3-8h12l3 8M9 9l2 2 4-4'],
  Overview: ['M3 5q0-2 2-2h5v11H3ZM14 11h7v8q0 2-2 2h-5Z','M14 3h5q2 0 2 2v2h-7ZM3 18h7v3H5q-2 0-2-2Z'],
  Board: ['M3 5q0-1 1-1h3v15H4q-1 0-1-1ZM17 4h3q1 0 1 1v9h-4Z','M10 4h4v17h-4Z'],
  Backlog: ['M3 7l9-4 9 4-9 4Z','M3 12l9 4 9-4M3 17l9 4 9-4'],
  Issues: ['M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1Z','M7 9l1 1 2-3m3 2h4M7 15h2m4 0h4'],
  Sprints: ['M14 2 5 14h6l-1 8 9-13h-6Z','M3 6h4m10 12h4'],
  Members: ['M3 20q0-7 6-7t6 7ZM13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z','M16 4a3.5 3.5 0 0 1 0 7m1 3q4 0 4 6'],
  Settings: ['M10 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z','M2 7h2m6 0h12M2 17h12m6 0h2'],
}
export function NavGlyph({ name }: { name: string }) {
  const [surface, lines] = glyphs[name]
  return <svg className="ws-glyph" viewBox="0 0 24 24" aria-hidden="true">
    <path d={surface} fill="currentColor" fillOpacity=".26" />
    <path d={lines} />
  </svg>
}
