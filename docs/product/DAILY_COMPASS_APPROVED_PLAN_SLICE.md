# Daily Compass — review, approve, save, undo (V2 development slice)

**Date:** 17 November 2026. **Status:** Implemented on `develop/dayframe-v2` only; NOT merged or deployed.  
**Founder-approved order:** Trust → a simple Daily Compass → real customer testing → later Rescue My Day / Goal Pathways.  
**Guiding principle:** **Powerful when needed. Simple by default.**

## What this iteration adds

Within the existing My Day → Plan my day panel:
1. Select up to three unfinished tasks, including already-timed activities.
2. Preview deterministic day-specific suggestions around fixed events and timetable periods.
3. If every selected task is either placed in a free slot or already has a time, explicitly press **Save this day plan**. There are **no silent calendar or task edits**.
4. A **Saved day plan** card appears. On browser refresh it remains present for that date. Untimed suggested sessions are stored separately from the underlying task records.
5. **Undo last change** restores the previous day plan, or **Remove saved plan** removes the approval only. Removing a saved plan never deletes tasks, events or routines.
6. If task data or fixed commitments change, the saved plan is marked **Review needed** and disables its direct Focus handoff until a new review. This is a user-facing staleness hint, *not* a cryptographic integrity guarantee.
7. Today's saved priority can open the **existing Focus Studio** with the related task selected, without automatically starting a timer.

## Data guarantees and backup compatibility

- New key: `dayframe.plans.v1`, separate from `dayframe.tasks.v1` and calendar data.
- The same journaling and optimistic stale-tab checks already used for tasks also protect saved plans. Failed approval should restore the previous state rather than overwriting existing data.
- Approved plans use date-only strings and local HH:MM slots, and do not rewrite recurring task templates. There is no account sync or server persistence.
- JSON backup format bumped to **version 4**, now including plans. Import still supports versions **1, 2 and 3**, treating older backups as having no saved plans. A V3 import intentionally replaces current saved plans with an empty set, with user confirmation of the overall data replacement.
- Input validation limits plan records, dates, clock values, priority IDs and session lengths. Invalid persisted plans are preserved for raw recovery rather than silently reset.

## Tests and current evidence

- Reviewed JavaScript syntax of the changed app and data-safety modules.
- GitHub Actions **Node 22 unit tests: 28/28 passed** (18 storage + 10 scheduling); JavaScript syntax passed. Earlier the same cases also passed in a V8 assertion harness.
- Added Chromium browser smoke tests for preview → save → verify separate storage → undo, plus invalid stored plans. Added a native-origin browser suite covering persisted plans across reload and V4 exports/imports.
- GitHub Actions [run 44029172725](https://github.com/raheemquham-prog/Dayframe/actions/runs/44029172725) **passed** Chromium simulated-storage UI smoke tests and **11/11 real localhost-origin browser checks**, including plan approval persisting after refresh, V1–V4 synthetic backup imports, and two-tab stale-write protection. The conversation's isolated browser runtime blocked localhost, so a GitHub-hosted Ubuntu runner was used instead. **Real device testing, genuine historical backup samples, and user research still remain.**

## Important limitations

- Saved suggestions are **displayed in Daily Compass**, not yet rendered as authoritative calendar events or applied to tasks. This deliberately avoids creating duplicate calendar records before the shared model is validated.
- Undo after a page reload requires the explicit **Remove saved plan** action; the previous in-memory approval state is not persisted as an undo stack. Undo within a session restores the previous approval.
- Automatic conflict detection is best-effort. Real localStorage is not a transactional database, and millisecond-level write races are still a known risk.
- A simple source-change hash flags stale plans; it is not a security hash and does not replace collision-checking or a future server-side revision system.
- Multiple time zones, DST, cloud sync, and offline multi-device conflicts are deferred until a proper account model is designed.
- No import of timetable PDFs/images, paid AI, email inbox access, authentication migration or unapproved hosting changes.

## Regression gate before merging

Automated Chromium real-origin tests are green. Next verify actual Windows/Android/iOS behavior, edge cases for storage-full conditions and migration from genuine historical backups, plus a full accessibility/security review. Test the planning experience with 10–15 real volunteers (the previous 12-person report used simulated profiles). Keep draft PR #1 unmerged and original `V1.0.0` untouched.

## How to try the dev build (fictional data)

Download the **develop/dayframe-v2** branch from the private repository. From the extracted project root on Windows:

```powershell
py -m http.server 8767 --directory dist
```

Open `http://localhost:8767` → **My Day** → **Plan my day**. Select a day with fictional tasks; preview, save, refresh, and remove a saved plan. Stop with Ctrl+C. Do not replace the older test folder while that version is running; each localhost port is a distinct browser storage origin.


## Usability refinement — saved plan is visible without reopening (17 November)

- The collapsed **My Day → Daily Compass** card now shows an approved-day summary (saved / needs review, completed priorities count, and a planned session when available). The existing **Review saved plan** button opens the full plan.
- Completing an approved task updates progress without falsely marking its saved plan out-of-date. Structural schedule edits (task time or duration, fixed events, timetable commitments) still trigger **Review needed**.
- Tested through isolated Chromium UI smoke tests and actual localhost-origin browser refresh tests in GitHub Actions. Those tests use fictional data, not the founder's browser or live site.
- Source-hash calculation was adjusted to distinguish progress from rescheduling. Older pre-refinement development plans may require one fresh review because their stored source hash included completion fields. No tasks or approvals are automatically deleted.
- Still needed: founder validation of the collapsed summary's clarity on Windows/Android and independent user testing.
