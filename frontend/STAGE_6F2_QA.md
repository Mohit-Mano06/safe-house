# Stage 6F.2 — Give the work more room
31 December 2026 · Frontend refinement (demo workspace)

## Implemented

- Picker: preserve the last selected card, its scroll offset and focus during the signed-in session; staggered entrance only on first visit. Recent ordering is held stable until Recent first is explicitly selected again or a new session begins. The switcher highlights the current project and searches accessible names/keys.
- Overview: sprint goal, one completed fraction and the shared segmented sprint status strip. Status tiles link to a temporary Issues view for the active sprint and status. For more than five open assigned items, "See all N in this project" opens a temporary project-scoped My work view. The across-project link remains separate. Project keys are visible on My work rows. No active sprint has one role-appropriate primary next action.
- Temporary hash routes (scope=sprint-todo, sprint-in-progress, sprint-done, project-open) accept only authorized projects and supported view/scope combinations. They start with the linked filters and saved sort/density; changes, Clear filters and Reset view are local to that temporary instance. Return to saved view restores the original filters/search/sort/density. The scope is a display filter, never an authorization mechanism.
- Navigation and filters: concise headers on non-Overview screens, distinct global versus local search, native Filter / View disclosures, removable filter chips and match count. Clear filters preserves sort and density; Reset view resets that view. Zero results offer recovery.
- Board and lists: no hover lift on dense rows/cards; one edge highlight plus title clamp, visible Move control on board and backlog and manual reorder guidance before dragging sorted backlog. Existing drag/drop, keyboard status menu, touch move, hierarchy and ranking logic remain unchanged.
- Sprint start/complete previews state the consequence before confirmation, including destination and previously completed Quest carryover. The existing completed history and estimate rules stay intact.
- Member directory explains unknown member roles once and removes repeated unavailable-role cells. Detail and policy views still explain roles honestly; browser preferences remain separate from read-only project access.
- Unslop-inspired review: prioritize legibility and intentional focus, not a generic redesign. Preserve dark glass, project artwork, blue/teal accents, current icon family and semantic colors. No new dependencies; shared-element animation and broader token/material/motion work are deferred to 6F.3.

## Contract and boundaries

Reviewed docs/api.md from main and prior Backend Technical Document/planning. Existing demo model, membership filters, permissions, user identity, write/validation rules, sprint history and persistence boundary unchanged. No auth, landing or API files modified. Linked scopes only filter already-authorized cached demo data; future live integration must await complete paginated results, map UUIDs and verify backend permissions. No browser control, live Firebase mutation, Jira changes, merge, new PR or manual Vercel deployment.

## Automated verification

- Production build and TypeScript compile: pass; app JS 176.94 kB minified / 53.47 kB gzip; CSS 135.56 kB / 29.80 kB gzip; vendor JS 382.36 kB / 116.97 kB gzip. No new runtime dependency; no measured frame-rate or load-time claim.
- Strict ESLint: pass, zero warnings/errors.
- Node suite: 145 passed, 0 failed, 2 hosted Firebase tests skipped (147 total). Four new tests cover drill-down correctness, account-scoped My work, malformed/revoked scope rejection, and rendered progress/personal preview.
- Simulated JSDOM interaction suite: all 16 groups passed, including three added groups for picker focus/scroll, temporary scope filter/density restoration and keyboard dismissal, and manual rank recovery. Existing auth form, issue hierarchy, viewer, sprint lifecycle, member and search groups also passed.
- Manual visual/real-device verification remains pending; JSDOM does not verify actual geometry, contrast, native focus, pointer fidelity, or frame rate.

## Hands-on review

1. Open a project card after searching or scrolling; return to All projects and confirm card/focus/scroll recover without replaying the entrance. Switcher: verify Current project and search by key.
2. Overview: verify sprint goal, segmented status colors and counts. Click Done, examine active sprint and status chips, change filters, then Return to saved view. Prior search, sort and density should remain.
3. In a project with over five open assigned issues, open See all in this project; compare with cross-project My work. Verify each row's project and visible scope, and no revoked project.
4. Try Board/Issues/Backlog/My work local search, Filter and View disclosures, nested keyboard choices/Escape, zero matches, Clear filters and Reset view. Check mobile positions, long labels, zoom and touch targets.
5. Drag on Board; use Move on touch/keyboard; switch backlog sort to Priority, verify Manual guidance, restore manual order, reorder and schedule an eligible Challenge with Quests. Verify no accidental rank change.
6. Start and complete a demo sprint; verify outcome, unfinished destination, completed Quest carryover, totals and historical snapshot. Review collapsed history.
7. Check member rows, details, open count, read-only access, sidebar preference; verify viewer cannot mutate data or see inaccessible projects.
8. Confirm landing/auth unchanged and reduced-motion/transparency settings. Save screenshots/feedback in the existing team QA tracker; do not mark live/manual test cases passed based on automation.

Next: 6F.3 visual language and motion; then optional pinned inspector evaluation (6F.4) and 6F.5 comparison/regression review.
