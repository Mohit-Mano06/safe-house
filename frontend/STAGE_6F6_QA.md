# Stage 6F.6 - Visual balance and personality restoration

## Intent
The team review found 6F.2–6F.3 too restrained compared with the older SafeHouse design. Restore the earlier visual character while retaining every 6F functional improvement. The earlier workspace, board, overview, picker and drawer styles in the source served as the reference; this is a selective material pass, not a byte-for-byte rollback of Vercel.

## Implemented
- Restored a richer blue, teal and violet ambient canvas and picker dot texture, project-specific reflections and stronger overview weave.
- Reintroduced dimensional gradients, reflective rims, shadows and project accents for the sidebar, switcher, active navigation, grouped overview/sprint/member/settings/backlog surfaces, board lanes, issue cards and picker cards.
- Restored blue action gradients, more luminous hover/focus feedback and raised menus, with a modest picker-only hover lift on fine-pointer devices. Dense work rows and board tickets retain stable geometry for scanning and dragging.
- Floating drawers, palette and project creation use stronger glass (18px blur, 130% saturation as a shared modal-only declaration). The pinned inspector gets a painted glass gradient, not live backdrop blur. No per-card blur or continuous ambient animation.
- Preserved existing routes, filters, validation, issue types, search, sprint rules, permissions, inspector/draft behavior, responsive layouts and auth. Reduced motion, still mode, reduced transparency and forced-colors alternatives retained. No new dependency or backend change; homepage/login unchanged.

## Verification
- Node test suite: 151 passed, 0 failed, 2 hosted Firebase checks skipped (153 total); added two regression tests for restored styling, no new repeated blur and sampled contrast.
- All 21 simulated DOM scenario groups passed, including board/backlog, pinning and draft guards, sprint lifecycle, project navigation and authentication form validation.
- Strict lint, TypeScript and Vite production build passed.
- CSS 159.97 kB / 34.23 kB gzip (previous 152.96 / 33.05); app JS 181.43 / 54.75 kB gzip; vendor JS 383.43 / 117.30 kB gzip, unchanged size. No claim of measured FPS or actual composited contrast.
- No browser control used for this stage; visual acceptance remains pending.

## Review before proceeding
Compare the local demo against the older Vercel deployment at the same viewport: project picker, sidebar, Overview, board and backlog, floating editor vs pinned inspector, sprint/member/settings surfaces. Try hover, drag, filtering, resizing and reduced-motion/transparency preferences. Prefer the richer materials if they improve personality without weakening readability or workflow. Review on real hardware for composition and performance; no new deployment, merge, PR or Jira edits. Next: homepage design review (6G), only after visual acceptance.
