# Dayframe V2 — Security-first patch candidate

**Development branch:** `develop/dayframe-v2` (do not overwrite preserved `V1.0.0`)

This package is a **patch candidate for the original static Dayframe site**, not a new application and not a public release. It contains the original V1 UI, tasks, calendar, timetable, My Areas and Focus Studio plus narrowly scoped safety improvements.

## Changes

- `dist/data-safety.js` adds validation of existing browser records, explicit recovery for invalid data, crash-recovery journaling of multi-key writes, best-effort rollback if a storage write fails, and strict validation/normalization of imports.
- `dist/app.js` uses the new safe storage layer without overwriting malformed data at startup. It adds a visible recovery alert and raw-data export path, forbids discarding broken records until a raw copy is downloaded, and restores the previous in-memory snapshot on failed persistence. Regular backup export warns that JSON can contain private data.
- `dist/app.js` validates formatted time values and escapes additional text/class sinks in HTML templates.
- Existing **Auto-arrange** becomes a preview-and-approve operation: it only schedules currently untimed, one-off tasks; avoids existing timed tasks, fixed calendar events and timetable periods; leaves recurring templates unchanged; and offers same-session Undo.
- `dist/index.html` loads `data-safety.js` before the original application. `dist/styles.css` includes styling for recovery notices.

## How to test locally

Serve `dist/` as a static site (`python -m http.server 8000 --directory dist`) and open http://localhost:8000. The local origin has separate browser-local data from your existing Sites domain. Run `node --test tests/data-safety.test.cjs` for unit tests. The optional `python tests/browser_smoke.py` uses Python Playwright and Chromium; it tests the DOM with a simulated in-memory storage service and cannot replace real browser/storage testing.

## Verification performed

- `node --check dist/app.js` and `node --check dist/data-safety.js`: passed.
- Node regression suite: 9/9 tests passed (invalid persisted records, valid dates/times, journal rollback/recovery, bad import data).
- Chromium DOM smoke tests with fictional records: initial planner & Focus Studio render; malformed storage warning and preservation; Auto-arrange preview/accept/undo without recurrence changes or fixed-event conflicts; mobile viewport without major horizontal overflow; no JavaScript page errors in tested scenarios.
- No tests performed against the private live Site; no real user data used, no real deployments.

## Critical limitations and hold points

1. This static browser-local V1 still has no multi-user authentication, server-side security controls or cloud synchronization. Do not claim it has secure accounts.
2. localStorage persistence with a journal and best-effort rollback is **not a full database transaction**. Quota failures and interrupted browsing require more cross-browser testing and real backup/restore trials.
3. Existing users may have old/malformed schemas that the stricter validators mark for **manual recovery rather than silent modification**. Test legacy V1 backups on an isolated browser profile before merging/deploying.
4. The Undo arrangement control survives only until the page is reloaded. Daily Compass will require an independent versioned plan store and durable Undo.
5. Hosting headers, Content Security Policy, access restrictions, and remote permissions were not reviewed. Test before any public multi-user launch.
6. **Customer demand is not validated**. `docs/research/STAGE0_VALIDATION_KIT.md` in the repo contains the 10–15 participant interviews and scenarios. Actual participant feedback remains outstanding.
7. Preserve `V1.0.0` unchanged; do not deploy this patch candidate to the current live site without explicit founder approval and testing on a safe, non-live preview.

## File policy

Do not upload `.sites-checkout/`, `.git/` from the Sites source checkout, `.openai/hosting.json`, real user data exports, browser storage dumps, secrets, or logs. This package intentionally omits those files.
