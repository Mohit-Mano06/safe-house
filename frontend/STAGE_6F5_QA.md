# Stage 6F.5 - Combined workspace review
31 December 2026

## Scope and decision
Reviewed 6F.1–6F.4 together on the current frontend-vercel source. Keep the existing workspace direction: restrained navy surfaces, semantic colors and icons, purposeful motion, glass for temporary overlays, and optional pinned inspector. Do not overhaul the tool or expand the inspector to other views without team evidence. No landing, authentication, backend/API or permission changes.

## Automated results after corrections
- Node: 149 passed, 0 failed, 2 hosted Firebase checks skipped (151 total).
- All 21 JSDOM interaction groups passed: landing and login validation, navigation and focus, project creation/switching, view preferences and scoped links, issue hierarchy and validation, board/backlog, sprint lifecycle, viewer isolation, member links and pinned inspector.
- Strict ESLint (zero warnings) and TypeScript/Vite production build passed.
- Build output: CSS 152.96 kB / 33.05 kB gzip; app JS 181.43 kB / 54.75 kB gzip; vendor JS 383.43 kB / 117.30 kB gzip. Bundle sizes are not frame-time measurements.

## Inbuilt browser: isolated local demo fixture
The fixture mounts actual workspace components with throwaway demo data, without Firebase and without backend writes. It is not deployed or included in the commit. All eight routes (My work, Overview, Board, Backlog, Issues, Sprints, Members, Settings) were checked at 1440x900, 1366x768, 1200x800, 390x844 and 320x720 CSS pixels: 40 route/viewport cases. Correct views and no horizontal overflow in the measured work areas. Desktop overview, board, backlog and pinned layout and mobile board were visually inspected. This is not a complete accessibility or physical-device audit.
- Native pointer drag moved SH-134 from To Do to In Progress, with feedback and no unintended issue drawer; backlog drag reordered SH-125 below SH-122. Mobile board tab switched to In Progress.
- Pinned issue edit: Next triggered dirty guard; Keep editing preserved draft. At 1199px fallback to modal and at 1200px repin preserved the draft. Pinned Save updated row and displayed Saved; Focus issue list and Close restored selected-row focus.
- Blank creation displayed Enter a title and focused the required title field.
- Overview Done drill-down showed three matching issues and temporary-view notice; global search for SH-123 opened the issue detail.
- Found two backlog polish defects: two-letter assignee initials clipped (e.g. RM); planned sprint with one item showed “1 issues”. Corrected owner trigger padding/alignment and singular grammar; added render assertion. Rechecked visible initials (16 desktop labels, none clipped; mobile-sized layout no measured clipping) and “1 issue” in the inbuilt browser. Final automated suite passed.

## Remaining acceptance work
- Team hands-on comparison: five sequential issues and two priority edits in floating and pinned layouts, alternating order; record completion time, errors, lost position and preference.
- Real phone touch, zoom, keyboard-only and assistive technology review; composited contrast, reduced motion/transparency, forced colors and real device frame timing on long backlogs. Simulations and viewport emulation cannot establish these.
- Hosted Firebase/Google and all production end-to-end checks, live backend data and authorization enforcement remain separate. Do not mark manual tracker cases passed solely on automation.
- No main merge, new PR, Jira modification or manual Vercel deployment.

## Next
Homepage/landing design review (proposed Stage 6G): research visual directions, gradients/background alternatives and selective refinements; preserve the current landing and login until a direction is approved. Then backend integration and security/end-to-end review, based on api.md and Backend Technical Document.
