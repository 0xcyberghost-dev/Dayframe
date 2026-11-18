# Dayframe — Private beta 0 readiness

**Development stage:** Work in progress, `develop/dayframe-v2` only. **No launch, merge, or live-site deploy authorized.**

## Goal

Confirm a first-time user can **Plan → Execute → Progress** without instructions or accidental data changes. The founder liked the cleaner calendar but had difficulty finding priority selection. The revised My Day surfaces the priority chooser by default, and a saved plan offers a direct **Start focus** handoff without starting the timer.

## Current trial build

Use a fresh local checkout/download of `develop/dayframe-v2`. From the project root:

```powershell
python -m http.server 8769 --bind 127.0.0.1 --directory dist
```

Open `http://127.0.0.1:8769` in Chrome or Edge. **Browser storage is tied to the exact origin** (scheme + host + port). This development instance does not share data with the live site or tests using different localhost ports. Do not assume that opening a newer port migrates saved plans or tasks from another port.

For reliability automation on a development machine, run `node --test tests/*.test.cjs`, `python tests/browser_smoke.py`, and `python tests/real_origin_storage.py`. The Playwright tests use fictional records and disposable browser contexts. The Node tests require Node.js; Python browser tests require Playwright and a supported installed browser.

## Founder test (first, before distributing)

Use **fictional tasks only**. Don't submit real private tasks, customer records or a downloaded data backup to anyone.

1. On **My Day**, create two tasks for today: one fixed-time and one flexible. Can you find **Choose your priorities** without instructions?
2. Select both, click **Plan my day**, preview the suggested schedule and verify fixed-time commitments are not moved.
3. **Save this day plan** and close Daily Compass. Does the saved-plan summary tell you what happened?
4. On **today**, use **Start focus** from the saved-plan summary. Verify the correct task is selected and the timer has **not** started without pressing the timer's separate start button.
5. Go back to **My Day**, mark a priority done, and confirm progress updates and the approved plan does not erroneously say **Review needed**.
6. For a future date, save a plan, refresh the browser, reselect that date and verify the saved-plan summary reappears. Undo a changed plan; also test **Remove saved plan**, which must not remove source tasks.
7. Open **Calendar**. Confirm appointment and one-time-task markers are understandable, recurring rituals do not create daily month dots, and the selected-day **Choose priorities** action navigates correctly.
8. Repeat the core flow on narrow mobile viewport and by keyboard (Tab, Space, Enter, Shift+Tab). Check readable focus indicators, screen reader labels and no horizontal overflow.

## Private beta recruitment (only after founder approval)

Aim for an initial **5–10 consenting participants** who represent different planning needs. Follow with a broader 10–15-person validation cohort only if evidence warrants it. Avoid collecting accounts, health data, precise location, work secrets or unnecessary personal information. Use **fictional examples** unless the user explicitly opts into using their own records.

Suggested mix: students, independent workers and people with a mix of fixed appointments and flexible routines. No claim that these people have been recruited or interviewed.

**Observation template:**

| Device / browser | Flow step | Completed independently? | Confusing point | Severity | Suggested improvement |
| --- | --- | --- | --- | --- | --- |
| Example only: Windows / Edge | Select 2 priorities | Yes | None | — | — |

Suggested severity: P0 data loss/security; P1 blocked basic workflow; P2 misleading or hard to discover; P3 cosmetic. Do **not** infer completion rates, timing or satisfaction from hypothetical profiles.

## Release gates

- [x] Git version history and V1 baseline kept separate on a development branch.
- [x] Automated Node tests, Chromium UI smoke, real-origin reload/backup/concurrent-tab safety tests on GitHub Actions.
- [ ] Founder confirms Dayframe V2 flow using latest development build on real Windows browser.
- [ ] Mobile device/browser and keyboard/screen reader usability checks.
- [ ] At least 5 actual people attempt the workflow with observed, consented feedback.
- [ ] Recheck security, raw backup/export, accessibility issues, zero unintended data edits.
- [ ] Founder explicitly approves merge and any private deployment.
- [ ] Optional beta version tag is created **only after** actual beta acceptance.

The dev code currently stores plans in `localStorage`. **Git is source control, not user-data backup.** Export the JSON data backup when needed; do not mistake a new local port for migration or cloud sync.

**Scope guard:** No PDF/image timetable import, cloud accounts, email integration, or Rescue My Day expansion until core planning is validated.
