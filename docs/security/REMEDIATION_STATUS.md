# Dayframe V1 safety remediation — status and gates

**Updated:** 16 Nov 2026  
**Baseline release:** `V1.0.0` remains unchanged at `c2ab2681c2c60a57482f069278aa237581fbe6d6`.  
**Live ChatGPT Site:** Not modified or redeployed.  
**Development branch:** `develop/dayframe-v2`.

## Tested local patch candidate (not yet merged)

A safety-hardening ZIP, `Dayframe-V2-Security-Hardening-Candidate.zip`, has been prepared in the founding ChatGPT conversation. This **has not yet been committed into this branch**, and is **not a public release**. It includes original static V1 assets with targeted changes and tests.

| Original audit finding | Local patch work / status | Gate |
| --- | --- | --- |
| DF-02 corrupt localStorage overwrite | Guard stored records on read; never overwrite malformed records on startup; visible recovery banner, raw recovery download and explicit discard | 9 unit tests + DOM smoke passed; cross-browser recovery outstanding |
| DF-03 import validation / recovery | Strict date/time/record bounds and unique IDs; normalize before confirmation; journal existing records and best-effort rollback | Unit tests passed; real backup migration trials outstanding |
| DF-04 HTML rendering | Validate stored time; escape formatted and selected dynamic strings | Browser DOM smoke with markup-looking task content passed; comprehensive sink audit outstanding |
| DF-05 unsafe auto-arrange | Preview and explicit acceptance; block calendar events, timetable and timed tasks; protect recurring templates; same-session Undo | DOM smoke passed; durable Undo planned for Daily Compass |
| DF-01 browser-local privacy | Warn before plain JSON exports; no misleading claim of cloud accounts or sync | Account-level isolation and durable sync not implemented |
| DF-06 hosting security | No site changes | Live headers and access-control verification outstanding |
| DF-07 external data / backup privacy | Clear JSON warning | Privacy and external resource review still needed |
| DF-08 source completeness | Preserve original static V1 structure, add one separate safety module | Reproducible source/project migration not established |

**Automated checks executed locally (fictional data only):** `node --check` on both app modules; `node --test` — 9/9 passing; Chromium DOM smoke via Playwright `page.set_content` with mocked localStorage — initial app/Focus Studio render, corrupt data preservation, auto-arrange preview/accept/undo with fixed event and recurrence, markup-looking input remains text, and mobile overflow check. These are **not real origin-persistence tests**, public deployment tests or an external security audit.

**Release blocker:** Do not claim the app is security-certified or production-ready. Before a public multiuser launch: verify live headers/TLS/access control; test actual browser storage recovery and import old-version backups on isolated profiles; check mobile browsers; design real user authentication and server authorization if cloud accounts are introduced; complete consent/privacy and accessibility review.

## Next step

Integrate the patch candidate into `develop/dayframe-v2` only, reproduce and expand the tests, and review the diff before any deployment. Ensure the current V1 release and current live Site are not changed.

## Customer validation

Stage 0 research and interview kit are in `docs/research/STAGE0_VALIDATION_KIT.md`. Competitor X feedback provides product hypotheses; **no 10–15 direct customer interviews have been completed**. Security hardening and customer validation are parallel readiness gates, not reasons to prematurely call the prototype a finished paid application.
