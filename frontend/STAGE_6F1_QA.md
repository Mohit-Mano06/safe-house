# Stage 6F.1 — Required fields and issue icons

31 December 2026 · BUG-003 · Manual acceptance pending

## Decisions

- The editable title uses a labeled inset field with a focus ring. An empty title has a visible footer hint. Ordinary validation stays actionable so a click or keyboard submission can focus the first missing field. Incompatible type changes and unsaved edits still require confirmation.
- Mission requires acceptance criteria. Spike requires a question and expected output. Chapter explains why sprint and points are absent. A Quest follows its parent Challenge. In a demo project with no eligible Challenge, the explicitly labeled Create both action validates a new backlog Challenge and Quest before publishing either to session state. Canceling discards both drafts. This is a local demo operation, with no new API contract.
- The same glyph now represents an issue in search, issue lists, filters, editor, board, backlog and scheduled sprint work. Chapter uses Library, Mission uses Bookmark, Challenge uses SquareCheck, Quest uses GitBranch and Spike uses FlaskConical. The chooser adds plain-language descriptions. Priority bars accompany priority text.
- Required project and sprint fields are labeled. Existing sprint restrictions, missing carryover selection and unchanged sprint edits have associated guidance. Viewer access remains read-only. Member deletion and Spike parenting policy are outside this change.

## Automated verification

Run from frontend with dependencies installed and Node 26. Run npm test, npm run lint -- --max-warnings 0 and npm run build. For the simulated interactions, provide jsdom 26 through NODE_PATH and run node scripts/stage6e-dom.mjs. No browser or live identity is required.

Local result on Node 26.15.1 — 141 passed, 0 failed, 2 skipped by environment (hosted Firebase lookup and production creation permission). Strict lint and production build passed. All 13 simulated interaction groups passed, including blank and whitespace titles, type guidance, first error focus, draft recovery, icon consistency, paired creation and cancellation, Viewer isolation and the sprint lifecycle.

## Hands-on checks for the team

1. Open a new issue on desktop and mobile. Find the title before typing. Try spaces, Enter and Create issue. Verify focus and visible guidance. Recheck at 320 px, 390 px and 200% zoom with the keyboard open.
2. Review all five type options and follow the same issue through search, backlog, board and inspector. Check contrast with reduced transparency and forced colors.
3. Try a Quest with an eligible parent. In a new empty demo project cancel a pair, then save a pair and follow the parent link. Reload resets demo data.
4. Check start and completion restrictions, discard confirmation, keyboard focus return and screen reader announcements. Record the actual build and browser in the testing tracker before resolving BUG-003.
