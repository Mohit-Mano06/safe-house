# Frontend review — 30 December 2026

Automated checks passed. Manual sign-off remains open. Reviewed frontend-vercel at ae9e7a3 in an isolated Linux workspace with Node 24.24 and the repository lockfile. The workspace uses sample project data. A reload clears session edits.

## Findings and verification

- Fixed the unresolved footer logo placeholder using the existing imported emblem. Added landing, asset and auth-mode rendering coverage.
- Stabilized registration error handling and corrected effect dependencies. Removed two obsolete lint suppressions. The authentication policy and server remain unchanged.
- From frontend, run npm ci, npm test, npm run lint and npm run build. The final suite passed 133 of 135 tests. The two Vercel-only Firebase lookup and creation-permission checks skipped locally. Lint reported zero warnings and errors. TypeScript and the Vite production build passed.
- A local production preview returned the app HTML for /, /login, /register and /projects. The logo, two motion scripts and four compiled assets returned HTTP 200 with non-HTML content.
- Eleven additional simulated DOM scenarios passed. They cover landing workflow/reset, navigation focus/Escape, board status actions, search, member and issue drawers, sidebar persistence, unsaved edits and save, Viewer isolation, sprint creation through closure, duplicate project keys and login field validation. The script simulates geometry, dialog APIs and reduced motion. It uses no credentials.
- To repeat the optional interaction checks on Linux from frontend, run the following in the same shell. This installs jsdom outside the project.

```sh
qa_dir=$(mktemp -d)
npm install --prefix "$qa_dir" --ignore-scripts --no-audit --no-fund jsdom@26
NODE_PATH="$qa_dir/node_modules" node scripts/stage6e-dom.mjs
```

## Manual sign-off on the reviewed build

- [ ] Check desktop, tablet, 390 px, 320 px and 200% zoom. Inspect long names, sticky controls, glass contrast, menu clipping and drawer scrolling.
- [ ] Check motion pause, reduced motion, keyboard-only navigation, native focus return, forced colors and a screen reader. Profile real scrolling and transitions.
- [ ] On an authorized deployment, run the two hosted tests. Use a dedicated approved test account for password signup, verification, repeat signup, reset, Google popup, reload and sign-out. Confirm an anonymous direct project link stays guarded.
- [ ] Test pointer and touch interactions on the board and backlog, keyboard alternatives, dirty navigation and browser Back. Confirm sprint carryover, history, Viewer controls and member-to-issue navigation.
- [ ] Compare designs with the team before signing off. Live project persistence, roster management and backend authorization remain separate integration work.
