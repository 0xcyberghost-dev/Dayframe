# Dayframe V2 — Security regression runbook

**Date:** 2026-11-16  
**Scope:** Static, browser-local V1 code retained on the `develop/dayframe-v2` branch. This is **not** a production certification.  
**Protected baseline:** GitHub release `V1.0.0` (unchanged).  
**Live deployment:** Unchanged; no new Sites version published.

## New data-integrity guardrails

- **Stale-tab protection:** A session records the raw application storage values after loading. Before writing it compares them with current values. If another tab or script changed the records, the app refuses to overwrite the newer data and shows a warning to reload (optionally after downloading a raw recovery backup). This is best effort: browser localStorage is not an atomic database; simultaneous writes can still race.
- **Recovery before deleting damaged records:** Even when the user explicitly chooses to discard unreadable records, the operation now writes a recovery journal before removing anything. Failures attempt rollback, and an interrupted operation can be recovered on the next load. Discard is never automatic.
- **Previous P0 behavior preserved:** Malformed browser records are retained until explicit user recovery; import schema limits and malformed dates are checked; Auto-arrange requires review and avoids fixed appointments and recurring task templates.

## Automated verification executed

All tests use invented data and operate offline; none touch private account data or the published Sites URL.

| Command | Result | Coverage |
| --- | --- | --- |
| `node --check dist/app.js` | PASS | JavaScript syntax |
| `node --check dist/data-safety.js` | PASS | JavaScript syntax |
| `node --test tests/data-safety.test.cjs` | **14/14 passed** | Validators, corrupted storage, import bounds, write rollback, crash journal, concurrent tab edits, journaling explicit discard |
| `python tests/browser_smoke.py` | **PASS** | Simulated-storage Chromium DOM: UI+Focus Studio, corrupt-data notice, proposed auto-arrange and undo, rendered input escaping, mobile width, simulated stale-tab conflict |

**Test limitation:** Browser smoke uses Playwright `set_content()` and a memory-backed localStorage shim; it is not a full-origin integration test. Direct Chromium navigation to a loopback HTTP origin was attempted in the restricted execution environment and failed with `ERR_BLOCKED_BY_ADMINISTRATOR`. Do not claim that cross-tab browser events or production hosting were fully validated.

## Founder-run manual check (separate, safe local origin)

1. In the **development** branch only, work from a local checkout or ZIP. In PowerShell from repository root: `python -m http.server 8000 --directory dist`.
2. Open `http://localhost:8000` on a test browser profile. This origin has separate localStorage from the existing ChatGPT Site.
3. Create fictional tasks, a fixed calendar event and a recurring timetable period. Reload; verify they remain.
4. Open the **same local origin** in a second tab. Change a task in tab A, then try changing it in tab B. Tab B should warn and refuse the stale save; after reloading B it should work normally.
5. Run Auto-arrange on an untimed one-off task. Preview first; check no collision with fixed commitments and no recurring template moved. Accept, then Undo.
6. Export a backup and import it into a **fresh test browser profile**, ensuring tasks/events/timetable/areas/Focus Studio continue working.
7. Test malformed backups and simulated browser storage exhaustion on a disposable profile; never import personal Site backups into a test build until privacy and compatibility have been reviewed.

**Do not upload real backups to GitHub or public chats.** Backup JSON is unencrypted.

## Remaining launch gates

- Local real-origin / multiple-tab and Android/iOS regression tests.
- V1 legacy backup compatibility (v1/v2/v3), backup/restore integrity on real browser storage, low-storage and interrupted-session handling.
- Full DOM insertion-point review, independent security review, and live hosting response-header/access inspection.
- If cloud sync/auth is later added: server-side access controls and privacy/legal review.
- Real Stage 0 interviews and observations (the founder's 12-person report explicitly says **simulated profiles**; it is scenario design, not completed customer validation).

## Build order

P0 trust & regression → first 5 real user sessions → complete 10–15 user interviews and refine Daily Compass → Stage 1 planning schema & deterministic algorithm → staged implementation → live deployment only with explicit founder approval.
