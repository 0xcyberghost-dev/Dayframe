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
- Ran **28 module/unit cases** against the source fetched directly from this branch using a V8 assertion harness (18 storage + 10 scheduling), all passed. This is not a Node or full-browser run.
- Added Chromium browser smoke tests for preview → save → verify separate storage → undo, plus invalid stored plans. Added a native-origin browser suite covering persisted plans across reload and V4 exports/imports.
- **Outstanding:** The new Chromium and native-origin end-to-end suites have not been executed in this conversation environment (loopback browser requests were previously blocked). Do not mark them passed until independently run. User device testing remains essential.

## Important limitations

- Saved suggestions are **displayed in Daily Compass**, not yet rendered as authoritative calendar events or applied to tasks. This deliberately avoids creating duplicate calendar records before the shared model is validated.
- Undo after a page reload requires the explicit **Remove saved plan** action; the previous in-memory approval state is not persisted as an undo stack. Undo within a session restores the previous approval.
- Automatic conflict detection is best-effort. Real localStorage is not a transactional database, and millisecond-level write races are still a known risk.
- A simple source-change hash flags stale plans; it is not a security hash and does not replace collision-checking or a future server-side revision system.
- Multiple time zones, DST, cloud sync, and offline multi-device conflicts are deferred until a proper account model is designed.
- No import of timetable PDFs/images, paid AI, email inbox access, authentication migration or unapproved hosting changes.

## Regression gate before merging

Verify browser-native localStorage, two tabs, storage-full simulation, corrupted-data backup/recovery, V1–V4 import/export, mobile display and day-specific approval behavior. Test with 10–15 real volunteers (the previous 12-person report used simulated profiles). Keep draft PR #1 unmerged and original `V1.0.0` untouched.

## How to try the dev build (fictional data)

Download the **develop/dayframe-v2** branch from the private repository. From the extracted project root on Windows:

```powershell
py -m http.server 8767 --directory dist
```

Open `http://localhost:8767` → **My Day** → **Plan my day**. Select a day with fictional tasks; preview, save, refresh, and remove a saved plan. Stop with Ctrl+C. Do not replace the older test folder while that version is running; each localhost port is a distinct browser storage origin.
