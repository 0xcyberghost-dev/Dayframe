# Dayframe V2 — Internal Alpha 01

**Private founder-testing build. Not a public release.**
**Scope:** Plan → Execute → Progress. **Powerful when needed. Simple by default.**

## Run on Windows (no Node, database, or paid service needed)

1. Extract the **Dayframe-V2-Internal-Alpha-01** ZIP to a new folder.
2. Double-click **START_DAYFRAME.cmd**, or open PowerShell in that extracted folder and run:

   ```powershell
   py -m http.server 8769 --bind 127.0.0.1 --directory dist
   ```

   If `py` isn't available, try `python` instead.
3. Open **http://127.0.0.1:8769** in Chrome or Edge.
4. Keep the terminal open while testing. Press **Ctrl+C** to stop the local server.

The start command only serves the files in this ZIP on your own computer. It does **not** deploy to the public internet.

## Important privacy and storage notes

Dayframe currently uses the browser's **localStorage**. There are no accounts or automatic cloud backups. Each browser origin (including the port) has separate storage. Data at the live Site, ports 8765–8768, or `localhost:8769` will **not automatically appear** at `127.0.0.1:8769`. Use fictional tasks for this test. Do not switch ports expecting your records to migrate.

Use the app's export-backup feature before deliberately importing or replacing any data. Do not share your personal task backups, screenshots containing private details, passwords, or access codes in testing feedback.

## What's included in this Alpha

- **My Day:** immediately visible priority checkboxes, suggested schedule preview and saved plan review.
- **Focus Studio:** on today's approved day plan, **Start focus** selects your next unfinished priority without automatically starting the timer.
- **Progress:** marking a priority complete updates the saved-plan progress; completing every priority displays a calm success message.
- **Calendar:** readable appointments, deadlines and one-time tasks; daily/weekly rituals remain in My Day. An approved Compass plan appears as a **separate status notice**, never as a fake fixed appointment or extra calendar dot.
- **Data safety:** saved plans stored separately, approval/Undo/Remove, validated backup V4 and prior V1–V3 synthetic compatibility, optimistic two-tab conflict guard.

This build has passed automated tests in isolated GitHub Actions Chromium. It is **not** yet approved for public release or validated with independent users.

## Send feedback

Open **TESTING_CHECKLIST.md** next to this file. Explore fictional situations and note what works, what is confusing, and what should change. Screenshots with fictional data are welcome.

**Version:** Internal Alpha 01 (development milestone, not a Git release tag). The `BUILD_INFO.txt` inside the ZIP records the exact source commit and test run.
