# Dayframe V2 — Calendar clarity implementation

**Date:** 17 November 2026  
**Status:** Implemented and tested on `develop/dayframe-v2` only. **Not merged or deployed.**  
**Source decision:** Founder approved keeping the month grid and subtle dots, simplifying selected-day readability, and keeping recurring rituals out of the calendar.

## What changed

- **Existing calendar visual design preserved:** Same month navigation, day selection, add-event controls, grid, and accent treatment.
- **Quieter month:** Event dots still show actual calendar events. Task dots now represent **one-time tasks** only; daily and weekly recurring tasks do not fill up every day with markers. No task records are deleted or changed.
- **Selected-day agenda:** Fixed events and scheduled one-time tasks appear together in chronological order under **Schedule**, with clearer title wrapping. Unscheduled one-time tasks appear separately under **To-dos due**.
- **Recurring rituals stay in My Day:** Calendar shows a short explanatory note when relevant. Recurring tasks remain available in their original My Day and Areas views, with their existing recurrence and completion behavior.
- **Accessible distinctions:** Event and task markers differ in shape as well as color; date buttons announce counts; keyboard focus is more visible; tasks remain editable from the selected-day list.
- **Responsive:** Month grid remains the primary view; day details appear below it on narrower screens.

**Trade-off to validate:** Existing recurring tasks are hidden from the calendar page regardless of whether they have a time. They are **not** deleted, and they remain visible in My Day. This is a deliberate trial of the founder's preference for a calendar representing events and one-time commitments. If real users need some recurring tasks visible, introduce an **explicit opt-in visibility setting** rather than making all routines appear by default.

## Test evidence (fictional records; no live users)

- `node --check dist/app.js`, `dist/data-safety.js`, `dist/compass-planner.js`: pass.
- `node --test tests/*.test.cjs`: **24/24 pass**.
- `python tests/browser_smoke.py`: **pass** using Chromium with isolated in-memory storage, including the existing My Day, Compass, Focus Studio, recovery UI and new calendar checks:
  - An event plus two one-time tasks show an event dot and a task marker.
  - Daily and weekly repeating tasks do not generate new calendar markers or appear in the selected-day calendar list.
  - Timed appointment precedes an afternoon scheduled task; an untimed task appears under **To-dos due**.
  - A change of calendar view does **not** modify stored tasks.
  - The 390px mobile view has no horizontal overflow.
- Desktop and mobile screenshots captured from the same local in-memory fixture.

## Remaining gates

- Real browser origin, legacy backup, concurrent-tabs, and storage exhaustion tests still require verification on the founder's Windows test machine. Simulated browser tests do **not** prove these scenarios on actual persistent storage.
- Validate calendar clarity with a small set of real users (the previous 12-person report was simulated profiles).
- Do not merge draft PR #1 or redeploy the Site before the review and explicit founder approval.
- Do not expand into email, timetable importing, or account features during this refinement.

## Next development

Finish real-origin reliability verification and 5+ observed user test sessions. Refine this calendar from observed feedback; then continue safe, reviewable, reversible day-specific plan persistence for Daily Compass.
