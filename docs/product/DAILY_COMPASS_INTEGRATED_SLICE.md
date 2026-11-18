# Dayframe V2 — First integrated Daily Compass slice

**Status:** Built on `develop/dayframe-v2` for local review. **Not merged, published or deployed.** This implementation is **read-only** with respect to planning: it previews suggestions but does not save new plans or move existing tasks.

## Why we built this first

Our founder-supplied `dayframe.md`, X feedback about too much setup, and the Stage 0 scenario research all point to one simple flow: **Choose up to three priorities → Preview an achievable day → Begin Focus Studio.**

Keep **Powerful when needed. Simple by default.** The new card is compact and collapsed by default, underneath the existing task summary. It is not another standalone dashboard.

## What is implemented in the existing V1 app

- `dist/compass-planner.js` is a side-effect-free engine, no calls to AI or external services.
- `dist/app.js` adds the optional **Plan my day** panel to **My Day** while preserving Tasks, Calendar, Timetable, My Areas, Focus Studio, quick capture, and existing navigation.
- Users can select at most three **existing unfinished tasks**, including tasks that already have a time.
- Fixed **calendar events**, weekly **timetable periods marked to show in My Day**, and already timed unfinished tasks are protected from collision. Selected scheduled tasks appear pinned at their original time.
- Users can set the planning window, see how much time is available and choose **Try a lighter plan** when work does not fit. Sessions include a 10-minute spacing buffer.
- The day-specific preview does not modify task times, recurrence templates or saved records. An invalid/missing duration is clearly signaled rather than guessed.
- On today's date, **Focus on this** navigates to the existing Focus Studio with that task pre-selected; it does not automatically start the timer.
- **Daily Direction** is short, rule-based, tied to the user's chosen priorities or known fixed commitments, and can be hidden for the current session.
- The panel is responsive and keyboard-operable; its initial design does not collect analytics.

## Tests run in the isolated development environment

- `node --check dist/app.js`, `dist/data-safety.js`, `dist/compass-planner.js`: passed.
- `node --test tests/*.test.cjs`: **24 passed** (14 storage security + 10 deterministic planner).
- `python tests/browser_smoke.py`: passed under Chromium with simulated localStorage, checking the existing app, data-integrity warning, scheduling preview, Focus Studio, read-only Compass preview and pinned timed tasks, injection-looking strings, and 390px mobile layout.
- Desktop and mobile screenshots were generated from the locally assembled development build with fictional/sample data. No live website involved.

## Run locally (Windows 11, no app rebuild)

From an extracted checkout of **this branch**:

```powershell
python -m http.server 8765 --directory dist
```

Open `http://localhost:8765` in Chrome or Edge, then choose **My Day → Plan my day**. To stop the server, press Ctrl+C. Use fictional tasks for initial review. This localhost origin is separate from the live Dayframe Site's browser storage.

## Important limitations and acceptance gates

- The new plan **cannot yet be approved and persisted**. Stage 1 needs a separate, versioned day-plan record keyed by task and date with reliable undo, rather than updating recurring templates.
- Some browser storage reliability checks have only been done with mocked localStorage; automatic testing could not navigate to loopback addresses due to `ERR_BLOCKED_BY_ADMINISTRATOR`. **Real-origin, multi-tab, offline/low-storage and legacy-backup testing is still required.**
- **The 12-person document described simulated users; no real customer interviews are claimed.** Interview 10–15 volunteers; test whether the integrated card reduces time-to-first-meaningful-action without confusing users.
- Security review and accessibility audit are still required for a public release. No account sync, external calendar connection or AI automation is part of this slice.
- `main` and the `V1.0.0` release must remain untouched. Any live deployment needs explicit founder approval.

## Next engineering gate

User-test the integrated preview and finish real-browser backup/restore regression; then implement explicit, reversible approval of **day-specific plan sessions** once the data model is reviewed. After that, tackle Rescue My Day and Goal Pathways in the documented order.
