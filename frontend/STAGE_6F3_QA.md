# Stage 6F.3 — Visual language and purposeful motion
31 December 2026

## Implemented
- Scoped workspace visual tokens: midnight navy, cool readable text, blue actions, restrained project-tinted identity. Neutral To Do, blue In Progress and mint Done; priority and warnings remain separate, and status text/icons remain.
- Three material levels: matte canvas, softly lit grouped work and strongest glass for temporary drawers, search palette and project creation. Dense board and backlog rows no longer request backdrop blur. Nested menus use solid raised material; project cards retain their original reflective artwork.
- Manrope headings, Inter UI, tabular numbers, restrained spacing and icon sizing. Quiet sidebar and selection indicator; no glowing navigation or lifting dense rows. Shared focus ring and coarse-pointer sizing.
- Motion: one-time picker entry (32 ms stagger), short picker-to-overview weave handoff, mobile board tab rail, transient placement edge (220 ms), focused drawer entry (250 ms)/exit (155 ms), and short control feedback. No layout-width or animated blur transitions. No replay on normal workspace returns. When a successful board move is hidden by filters, show a focused recovery message with Clear filters and Dismiss.
- Reduced-motion, reduced-transparency and forced-colors rules; existing still mode preserved. No new dependencies. Adapted Unslop's anti-generic UI principles to the established SafeHouse visual identity, without replacing the glass aesthetic.

## Scope and limitations
No changes to landing, authentication, backend endpoints, authorization, demo model, workflow rules or saved data format. The API contract and Backend Technical Document remain the integration boundary. The picker-to-overview effect is a one-shot weave handoff, not a geometry-based shared-element morph. No browser control was used. No claim of verified visual quality or FPS based on simulated DOM. No new PR, main merge, Jira change or manual Vercel deployment.

## Automated QA
- TypeScript and production Vite build passed (CSS 150.42 kB / 32.68 kB gzip, app JS 177.67 kB / 53.65 kB gzip, vendor JS 382.36 kB / 116.97 kB gzip).
- Strict ESLint passed.
- Node: 147 passed, 0 failed, 2 hosted Firebase checks skipped (149 total). New tests cover token contrast on opaque materials and stylesheet preference/blur scope.
- Simulated JSDOM: 17 groups, including board placement reset, mobile tab semantics, hidden move focus/recovery and arrival-only animation flag. Existing navigation, filters, issue hierarchy, sprint lifecycle, viewer isolation, members, login validation and landing workflow regressions remain covered.

## Hands-on QA (pending)
1. Compare picker, Overview, Board, Backlog, Issues, My work, Sprints, Members and Settings at desktop, narrow laptop and mobile widths. Verify consistent spacing, legible hierarchy, no clipped titles or icons.
2. Enter from the picker; inspect the weave handoff; navigate away and back, collapse sidebar and switch projects. Verify no repeated entrance or lost picker position.
3. Move issues with drag, keyboard menu and mobile touch control; check short edge feedback, tab indicator, focus and filter behavior.
4. Open and close every drawer, project create dialog, palette and nested choice menu. Check native Escape, focus restoration, scroll and stacking. Check that project tint is not mistaken for priority/status.
5. Test reduced motion, reduced transparency where supported, forced colors, browser zoom and coarse-pointer interactions. Measure actual composited text/controls against glass backgrounds; token sampling is not full accessibility verification.
6. Profile real phone/laptop scrolling and long backlog under CPU throttling; look for costly compositing/layout and aim for 16.7 ms per frame at 60 Hz. Bundle sizes are measured; frame times are not.
7. Confirm the landing and authentication remain unchanged, using existing manual QA tracker. Do not mark a manual or hosted test passed based on automation.

Next: 6F.4 optional pinned-inspector evaluation, then 6F.5 comparative visual and regression review.
