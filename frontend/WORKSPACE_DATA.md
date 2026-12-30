# Stage 6B.3 workspace data handoff

The signed-in app still opens an in-memory demo. Firebase and /api/access still control entry. The project picker, switcher, overview and issue editor share a TanStack Query snapshot keyed by Firebase UID. Each mounted user session owns its QueryClient. A reload or sign-out discards edits. Recent project keys remain a separate local preference. The demo does not use network availability to decide whether to load.

## Service boundaries

- src/services/workspace/types.ts defines the UI models, API issue fields, role checks, query keys and safe error messages. Use canWrite for issue edits. An unknown role grants no write controls. Authorization must also be enforced on the server.
- demo.ts loads cloned sample projects and seeded issues. Demo IDs, display initials, role labels and the Backlog display state are local conveniences. Never send them as API IDs or workflow statuses.
- api.ts implements the read paths from ../docs/api.md. Supply a trusted deployment-owned /api/v1 base and getWorkspaceIdToken from services/firebase.ts after backend approval. Never derive the base from a request parameter. The adapter is intentionally disconnected from the deployed UI. There is no environment toggle that bypasses auth or silently restores samples.
- queries.ts provides profile, project list and per-project overview query options. Scope every query to a signed-in UID. Use the backend profile UUID returned by /auth/me for assignee comparisons. This profile GET can initialize the user's backend record. The adapter sends no project, sprint or issue mutations.
- Projects.tsx owns session isolation, loading, error, retry and empty states. The responsive skeleton follows the project grid and respects reduced motion. Non-retryable access failures present sign-out. Demo data is immediate, so the skeleton may be brief.

## Mapping and limits

Resolve the route key against accessible projects, then use the UUID for requests. Fetch the list once without additional per-card requests. The current API returns plain arrays. Request 100 at a time until a short page, including an empty page after an exact multiple. The planned items/limit/offset/total format is also accepted. Reject inconsistent pages, duplicates and mismatched projects. Offset pagination cannot guarantee a consistent snapshot while records change. Prefer the target board and backlog endpoints when available.

The live overview loads project detail, then its sprint and issue pages. Keep todo, in_progress and done independent from sprint assignment. Only issues assigned to the single active sprint contribute to completion. No active sprint gives null counts. An empty active sprint has zero counts and no percentage. Multiple active sprints and dangling sprint references reject the result. Default backlog excludes completed work and Chapters. Project work uses assignee UUID, regardless of sprint. The UI still uses the demo overview calculation and demo roster until Stage 8.

## Verification and next steps

Run npm test, npm run typecheck, npm run lint and npm run build from frontend. The API tests use injected HTTP fixtures and native TypeScript imports (use Node 24.12+). No Firebase credentials are required for these fixtures. For manual QA, check that switching projects retains edits, signing out clears them, invalid project links return to the picker, and empty/active/viewer projects render correctly.

Before live use, coordinate backend approval/revocation checks and project role enforcement. Confirm the final roster and role schema, connect API query results to the views, replace initials with backend IDs, implement authorized mutations plus invalidation and conflict handling, and test with a staging backend. Never treat demo roles as access control. Full integration, live authorization testing and Stage 6C issue interactions remain separate work.

## Stage 6C.1 - Active sprint board

SprintBoard.tsx renders three lanes with sticky headers and switches to a single lane with status tabs at 735px of available board width. Search, type, owner and density reuse workspace controls. Column counts follow filters. Header and Overview totals use the entire active sprint through boardIssues in model.mjs. Cards show optional estimates (including zero) and parent keys. The Move menu supports touch and keyboard. Desktop pointer capture cancels on Escape. There is no manual ranking. CSS limits blur to headers and respects motion preferences.

boardRules.ts validates local moves and drawer saves before replacing the session snapshot. Existing types are fixed. A Quest follows its Challenge. New Quest creation needs a parent picker in the later editor stage. Stage 6C.2 supersedes the original demo scope rules. Use the Backlog for transfers. A rejected move leaves data unchanged. API status PATCH, If-Match, conflict recovery, server permissions and live writes are pending. No new dependencies.

Local review on 30 December 2026 used an isolated Vite build with a fixture identity and only static demo assets served on loopback port 8462. The normal app still requires sign-in. Reload discards changes. From frontend run npm test, npm run build and npm run lint. sprint-board.test.mjs checks state transitions and scope. board-render.test.mjs uses Vite and React server rendering without a browser.

Manual checks
- Open #/SH/board. Expect three cards per lane. Move SH-134 via drag or the three-dot menu. Verify progress in Overview. Filter by owner and confirm the full total stays nine.
- Try completing SH-131 with SH-130 open. Complete SH-130 first, then SH-131. Reopen the parent before reopening the child.
- Check keyboard focus, Escape, smooth movement, narrow-screen status tabs and reduced motion. Try the drawer, create an issue and search for a missing key.
- #/TDE/board is read only. #/RLY/board links to Backlog with no active sprint. Browser and hosted checks remain manual.

## Stage 6C.1.1 - Desktop drag fixes

boardDrag.ts captures the primary mouse or pen pointer after press. A six-pixel threshold distinguishes dragging from opening the drawer. A floating preview ignores hit testing. Release resolves the closest column inside this board, including nested card content. Same-column and outside releases do nothing. Escape, lost capture, blur and pointer cancellation remove highlights and the preview. Narrow and touch layouts use the existing Move menu. No within-column sorting.

Local preview retest on 30 December 2026 confirmed SH-134 over SH-131 and back over SH-132, a direct move to Done, empty-space return, same-column cancellation and blocked SH-131 completion. tests/board-drag.test.mjs simulates interruption, release-position and scope cases. Full suite 63 passed, 2 hosted checks skipped. No live writes.

## Stage 6C.2 - Ranked backlog

Backlog.tsx and backlog.css render compact, collapsible sprint groups and a ranked unscheduled list with a sticky frosted header. Workspace session loading, errors and retry are shared with the picker. Editing uses the existing drawer. The list handles no sprint, empty, no matches and viewer states. On narrow screens use the issue drawer for priority and the Move button for ordering and scheduling. The same pointer helper as the board supports grips with Escape cancellation. No extra packages.

Model and API boundary
- Backlog is sprintId === null. Status is independently To Do, In Progress or Done. Default counts exclude Done and Chapters across the backlog and overview. Sprint groups are separate and stay visible when filtering the unscheduled list. Newest uses the demo numeric issue suffix. Manual order is the sequence of issues in the shared session cache. Reload or sign-out discards changes.
- backlogRules.ts applies one before-anchor against the complete list. Hidden entries keep their relative order. The end target means the absolute end. Sorting disables ranking. A snapshot of ordered IDs rejects stale local actions. For live reads follow docs/api.md pagination. The target versioned backlog and move endpoints must supply real rank, adjacent IDs and backlog_version. On 409 refresh before retrying. Never publish client-computed ranks.
- Use a separate scheduling confirmation for open issues. Parent moves include all Quests with status intact. The current nullable sprint_id PATCH alone cannot guarantee atomic family updates. Await backend membership enforcement, version checks and transactional moves before enabling writes. The local demo has no remote mutations. Starting and completing sprints remain out of scope.

Checks and manual review
1. Open #/SH/backlog. Expect six default rows out of nine unscheduled. Expand Sprint 03 and Sprint 04. Use Show chapters or change Open to Done.
2. Drag SH-121 before SH-125 or use Move before. Sort by priority and switch back. Check that manual rank survives. Try combined search, type, priority, owner and status filters. SH-120 has zero points.
3. Move SH-123 to Sprint 03. Check the preview lists SH-122 and completed SH-116. Confirm. Board totals should change from 3 of 9 to 4 of 12. Return the family to backlog. Try moving SH-122 independently and follow its parent link.
4. Move SH-119 to Sprint 04 and check it stays In Progress without entering the active board. Check Relay (planned only) and Tide (viewer).
5. Run npm test, npm run build and npm run lint. Tests include backlog.test.mjs, board-render.test.mjs and the existing drag and scope suites. No browser interaction or hosted mutations during this checkpoint.

## 6C.3A - Issue panel layout, 30 December 2026
Local review only. A shared 486 px drawer expands to 860 px with writing on the left and properties on the right when space permits. Mobile uses the full screen. Save preserves filters. Sprint, points and parent are context only. Existing demo edits remain session-only.
Check http://127.0.0.1:8462/#/SH/board. Open SH-130, confirm SH-131 and Sprint 03, type a description, expand and restore without losing the draft, then save and reopen. Check SH-129 shows zero points, Tide is view-only and a filtered backlog retains filters. Cancel discards edits without a prompt at this stage.
Build passed, 71 passed, two hosted checks skipped, four existing lint warnings. Preview HTML and both assets returned HTTP 200. Browser interactions and visual layout await manual review. No push or deployment.
Next after review is 6C.3B creation defaults and type-specific fields, then 6C.3C inspection and hierarchy, then 6C.3D unsaved changes, keyboard and polish.

## 6C.3B - Issue creation, 30 December 2026
Review with 6C.3A at http://127.0.0.1:8462/#/SH/board. Create on Board for the active sprint or from Overview, Issues and Backlog for unscheduled work. All start To Do, Medium, Unassigned, Challenge. Only To Do has a lane shortcut.
Test SH-131 Add Quest and inherited sprint, optional Mission and Chapter parents for Challenges and Missions respectively, zero points, Chapter exclusions and switch-type confirmation. Mission acceptance criteria and Spike question and expected output are required during creation and included in the demo description. No new API fields or live writes. Reload resets demo changes.
75 passed, two hosted tests skipped. Build passed, four existing lint warnings, no errors. HTTP 200 for local HTML and both assets. Interactive review pending. No push or deployment. Next is 6C.3C issue inspection and hierarchy after combined review.

## 6C.3C and 6C.3D - Issue details and draft protection, 30 December 2026
Open SH-123 in a filtered backlog. Inspect progress and follow SH-122, then go back. Try completing SH-123 with unfinished work. Check the blocker names and open the child. Edit title, description, owner, priority, points or workflow. Type and parent stay fixed. Schedule from Backlog. Viewers can inspect only.
Check Escape with a menu open, then with unsaved text. Try Keep editing and Discard changes on close and linked navigation. Test Ctrl/Cmd+Enter, reopening from the saved notice and the compact and expanded layouts. Test browser Back and mobile manually. No deletion or live workspace writes.
79 tests passed including rendering, project boundaries, completion rules and dirty drafts. Two hosted checks skipped. Production build passed. Lint has four existing warnings, no errors. Local preview HTML and assets returned 200. No browser automation. Signed-in, interactive and mobile checks remain for review.

## 6C.3 browser acceptance pass - 30 December 2026
Tested isolated demo in the in-app browser. Passed desktop compact/expanded layout, draft retention, Ctrl+Enter save, saved notice, all five creation types, required Mission criteria, Spike content, Quest inherited sprint and zero points, Chapter switch warning, hierarchy and progress, completion blocker, linked dirty-navigation prompt, Escape menu dismissal, discard, backlog filter retention, Overview count refresh, Tide Viewer restrictions. Found browser Back could silently discard drafts. Replaced external hash snapshot with guarded route state and verified Back -> Keep editing preserves data, navigation -> Discard reaches target. Small viewport (300 CSS px on browser override) had wrapping assignee; fixed and verified single-line control, full drawer and visible footer. No console errors observed. 79 tests pass, 2 hosted tests skipped, build passes, lint 0 errors and 4 existing warnings. Demo data reset. Live Firebase sign-in and actual backend writes outside this browser acceptance. Remaining exhaustive real-device, keyboard and hosted account testing not claimed.
