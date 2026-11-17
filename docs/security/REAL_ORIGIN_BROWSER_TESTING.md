# Dayframe V2 — real-browser storage test checkpoint

**Date:** 17 November 2026  
**Target:** `develop/dayframe-v2` only. The published Dayframe Site, `main`, and GitHub `V1.0.0` are untouched.

## What was actually run here

- `node --check` on `dist/app.js`, `dist/data-safety.js`, `dist/compass-planner.js`: **pass**.
- `node --test tests/*.test.cjs`: **28/28 pass**, verified by GitHub Actions on the development pull request.
- `python tests/browser_smoke.py`: **pass**, in Chromium with synthetic in-memory `localStorage` and fictional records.
- Additional Chromium simulated-storage interactions for importing V1, V2 and V3 backup files, simulated quota failure, and exported JSON download: **pass**.
- **Real-origin suite passed in GitHub Actions (Ubuntu 24.04, Chromium).** The first isolated test runtime blocked localhost navigation; we moved verification to a GitHub-hosted runner. GitHub Actions workflow run `44029172725`, commit `a843d165`, completed successfully with **11/11 real-origin checks**, including actual browser localStorage persistence and same-origin multi-tab conflict behavior. Latest application changes also include an independent no-silent-plan-deletion safeguard (commit `6dd6a865`) tested in that successful run.

## New automated test: `tests/real_origin_storage.py`

The script uses a real local browser origin rather than replacing `localStorage` with a JavaScript Map. It binds the test HTTP server to **127.0.0.1 on an ephemeral port**, uses disposable browser contexts and fictional tasks, and does not navigate to ChatGPT Sites or GitHub.

It covers, in order:

1. New-install data persists across a real page reload.
2. Actual same-origin multi-tab conflict blocks a stale edit and allows reload recovery.
3. Corrupted saved JSON remains available for recovery after reload, with a visible warning.
4. Startup journal recovery restores interrupted writes.
5. Native `Storage.prototype.setItem` quota-error simulation causes rollback and a warning (this **simulates** quota; it is not a full-disk test).
6. Import via real file input of backup versions **1, 2 and 3**, with confirmation and reload persistence.
7. Backup download includes the current version and records, only after confirmation.

## Running it locally on Windows 11

With Python installed, extract/download the current `develop/dayframe-v2` branch files in a **test directory**. From that repository root:

```powershell
py -m pip install playwright
$env:DAYFRAME_BROWSER = "msedge"
py tests/real_origin_storage.py
```

Microsoft Edge is already installed on most Windows machines. If necessary, instead use a Chromium browser installed by Playwright:

```powershell
py -m playwright install chromium
$env:DAYFRAME_BROWSER = "chromium"
py tests/real_origin_storage.py
```

**Do not** run the test on the published Dayframe URL. It is designed to work only on the loopback test origin with fictional data. No account credentials or personal backups are needed. The printed result should contain individual `PASS` lines and an all-passed summary. If any assertion fails, keep the console output (excluding personal paths) and report it. A failure may reveal a real defect; **do not merge/deploy** until resolved.

**Verified CI:** [Dayframe V2 safety and browser checks — run 44029172725](https://github.com/raheemquham-prog/Dayframe/actions/runs/44029172725). Also passed: browser smoke tests using fictional tasks, JavaScript syntax and 28 Node unit tests. The runner never accesses the live Dayframe Site. This is *automated Chromium on GitHub-hosted Ubuntu*, not Android/iOS, and does not prove zero bugs.

## Still unverified

Even after a successful local suite, these items remain: Android/iOS browser differences, real storage quota exhaustion, cancellation/rollback edge cases, actual older exported backups from V1 (with private data protected), reliability under simultaneous millisecond-level writes, and host security headers/TLS. Import compatibility tests use synthetic version labels and structure, not every historical backup export shape.

**Release gate:** Keep Draft PR #1 unmerged and never redeploy the live Site until reviewed and explicitly approved.
