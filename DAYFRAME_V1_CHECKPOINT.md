# Dayframe — v1 baseline checkpoint

**Checkpoint prepared:** 2026-11-15  
**Purpose:** Preserve the known deployment history and establish a stable baseline to import into GitHub.

> **Important:** This document is a release record, **not the Dayframe application source code** or a GitHub source-code backup. GitHub rollback requires the actual project source to be pushed to this repository.

## Current last-known deployed version

- App: **Dayframe — Your daily command center**
- Private site: https://dayframe-planner-quham-2026.balancedfield1.chatgpt.site/
- Sites project ID: `appgprj_6af0e8501df08191b731ddacbd96a60f`
- Last confirmed private deployment: **2026-11-09**, after adding independent timetables and My Areas dashboards.
- Site version ID: `appgprj_6af0e8501df08191b731ddacbd96a60f~appgver_2a613ba9efc8819199981aa1423f70fe`
- Corresponding source-repository commit recorded by Sites: `ced14fff4bf684bd2d945d683c392486800deaf7`
- Status: deployment succeeded as reported by Sites on 2026-11-09. The live site's status has not been reverified on 2026-11-15.

## Development milestones in Sites

| Iteration | What changed | Sites-associated commit |
|---|---|---|
| 1 | Initial Dayframe planner: daily tasks, routines, focus timer, personal preferences | `6c5e1baa5e129bdc36fd52155bd86644dfc70ce4` |
| 2 | Universal (not cybersecurity-specific) starting experience; calendar, timetable, routines | `742a76ea46810431d315011aa9f740d37945e4d0` |
| 3 | In-app deletion confirmation | `1a191a99f41e881b9f28748157dc59235f899b00` |
| 4 | Multiple learning-resource choices and clickable workspace overview | `e7b32a768f20ea87b21fc38d7a18426c9e4e43a8` |
| 5 | Task selection and bulk-delete confirmation | `2de48a52ad0ad49a214b5ef41d7e932b8a4a85d9` |
| 6 | Independent weekly timetable and My Areas dashboards | `ced14fff4bf684bd2d945d683c392486800deaf7` |

These SHAs were reported by **Sites' own source repository**, not by this GitHub repository.

## Steps to finish the v1 GitHub backup

1. Export or obtain the complete original source of the current Dayframe Sites project (not just screenshots or the deployed website).
2. Review source for secrets and personal data. Exclude `.env` files, tokens, generated build directories, and local user-data backups.
3. Commit app source on `main`, with message such as `chore: save Dayframe v1 source baseline`.
4. Tag that **source commit**, not this documentation-only commit, as `v1.0.0`.
5. Verify the source files and tag on GitHub.

**Reminder:** Dayframe user tasks were described as browser-local data. Saving app code to GitHub does not back up those user tasks; export the app's data separately if needed.
