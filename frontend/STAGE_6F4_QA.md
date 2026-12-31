# Stage 6F.4 — Optional pinned issue inspector
31 December 2026

## Experiment
- Open an existing issue in Issues or My work on a viewport at least 1200 CSS pixels wide. The familiar floating drawer has a labeled Pin control. Pinning makes a nonmodal split view; Unpin restores the floating drawer. Closing or leaving the route ends the experiment for that session/view; no stored mode preference.
- The list remains interactive with a visible current-row edge, project-qualified identity and independent list/inspector scrolling. Previous and Next follow the current visible filtered/sorted sequence, never wrap and are disabled at the boundaries. Focus issue list provides a direct keyboard return without closing the panel. If edits or filters remove the selected issue from the results, the inspector remains open with an explicit outside-current-view message and no invented position.
- Both layouts use the existing IssuePanel, validation, hierarchy, write rules and actual project role. The same draft survives pin/unpin and automatic floating fallback below 1200 CSS pixels; widening restores the pinned layout while it is open. A successful pinned save refreshes the baseline, keeps the inspector and shows Saved. Selecting another issue, creating new work, leaving the route or opening another workspace overlay with dirty edits uses the existing discard/keep-editing guard. The pinned region is not a focus trap; Escape inside closes or resolves the guard, and closing returns focus to the selected row or view heading.
- Creation (including Add Quest), narrow screens, Board, Backlog, Sprints, Members and Overview keep the floating modal. No second editor, runtime dependency, API/permission change or persistent inspector data. The inspector uses the Stage 6F.3 grouped material and quiet frosted edge, not full-strength blur on a persistent surface. No animated resizing; reduced-transparency and forced-colors alternatives remain.
- Intentional experiment: the 1200 CSS pixel breakpoint and non-persistent pin state are initial defaults chosen to protect list room. Validate with real devices before making the mode permanent.

## Automated QA
- TypeScript and production build pass; CSS 152.93 kB / 33.04 kB gzip, app JS 181.41 kB / 54.75 kB gzip, vendor JS 383.43 kB / 117.30 kB gzip.
- Strict ESLint passes.
- Node: 149 passed, 0 failed, 2 hosted Firebase tests skipped (151 total). New tests cover eligibility and previous/next with project-qualified identity, filter changes and boundaries.
- JSDOM: all 21 groups passed, including four new groups covering optional nonmodal selection, list scroll/focus, previous/next, dirty keep/discard, responsive fallback and retained draft, save, filtered selection, Escape/return focus, modal creation, route guard, My work, unpin and view-only project scope. All 17 previous groups passed.
- JSDOM simulates viewport preferences and focus; not visual verification, native focus/pointer proof or measured real-device performance. No browser control, auth or backend changes, new PR, main merge or manual Vercel deployment.

## 6F.5 hands-on comparison (pending)
1. Compare the existing floating drawer and pinned inspector on the same demo data: open five issues in sequence, change two priorities, save, find a filtered-out selection, navigate with previous/next and return to the list. Record task time, wrong edits, lost position, help requested and preference; alternate which mode reviewers try first.
2. Verify the initial list remains usable at 1200, 1366, 1440 and wider CSS pixels with both sidebar states, long titles, filters, full notes and dropdowns. At 1199px, mobile and 200% zoom, verify the modal fallback. Resize mid-edit in both directions, inspect draft and focus, and use keyboard only. Check that a filtered selection does not jump to another record.
3. Test dirty transitions to row, next/previous, new issue, search, account/project switch and route. Keep Editing must preserve the exact draft; Discard must apply only the requested transition. Test save errors and closed-sprint/viewer read-only rules. Creation and hierarchy additions remain modal. Compare real scroll position and focus behavior.
4. Check text contrast over the actual surfaces, forced colors, reduced transparency/motion and frame timing on real laptop/phone. Avoid expanding to more views unless split mode clearly improves triage. Retain the existing modal as fallback if the experiment does not earn its space.

Next: 6F.5 combined review of 6F.1–6F.4, design comparison and regression checklist; then decide on frontend acceptance and backend integration order.
