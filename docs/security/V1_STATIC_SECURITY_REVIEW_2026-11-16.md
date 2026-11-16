# Dayframe V1 — Source Code Security Review

**Review date:** 16 November 2026  
**Repository:** `raheemquham-prog/Dayframe` (private), branch `main`  
**Baseline release tag:** `V1.0.0` → `c2ab2681c2c60a57482f069278aa237581fbe6d6`  
**Review type:** Static source inspection, secret-pattern scan, repository/file-integrity verification, and JavaScript syntax check. **Not** a penetration test, full browser test, or live-host configuration audit.  
**Changes made to application:** **None.** No GitHub source files were changed, and no website was redeployed.

## Executive verdict

**Dayframe V1 is successfully preserved as a private GitHub baseline, but it is not yet ready to be presented as a security-reviewed public, multi-user product.** No recognizable credentials, API keys, private key blocks, hard-coded email addresses, or authorization tokens were found in the current reviewed repository files. No remotely exploitable vulnerability was *demonstrated* in this static audit. The most important risks are **personal-data durability/privacy and data-import integrity**, followed by defense-in-depth around HTML rendering and deployment security controls.

This is a static, browser-local application. The absence of server-side authentication is a **current architectural limitation**, not evidence that a server endpoint is vulnerable: there is no server-side account system in this recovered source.

## Exact source and integrity verification

Reviewed the actual recovered GitHub baseline files, not screenshots or the product strategy:

| Path | Git blob SHA (first 12 chars) | Size | Review |
| --- | --- | ---: | --- |
| `dist/app.js` | `6a30454d6369` | 87,308 bytes | Read, traced storage/import/render and control flows; syntax checked |
| `dist/index.html` | `32aba25ec144` | 19,371 bytes | Reviewed forms, script/CSS references, external links and data disclosures |
| `dist/styles.css` | `93135e281839` | 47,396 bytes | Reviewed for remote imports and referenced resources |
| `.gitignore` | `06cd03698e2d` | 401 bytes | Verified Sites metadata, environment and archive excludes |
| `V1_EXPORT_NOTES.md` | `9ed401d958ce` | 1,472 bytes | Reviewed for exposure and scope statements |

The three deployed assets match the uploaded `Dayframe-V1-Source.zip` byte for byte and the exact Git object SHA values in GitHub. The release tag points to the commit containing the `.gitignore` and recovered source. `.openai/hosting.json` is **not** in the tracked GitHub tree. `node --check dist/app.js` passed. The HTML's local asset references (`./app.js`, `./styles.css`) exist in the same `dist/` directory.

### Findings and recommended treatment

#### DF-01 — HIGH for public use: browser-local sensitive data, no account isolation or synchronization

**Evidence:** `dist/app.js:3–10, 79–104, 86, 558–560`; `dist/index.html:129–131`.

Tasks, notes, personal goals, calendar events, and focus history are saved in browser `localStorage` in readable form, under origin-scoped keys; exports are plain JSON. Any other JavaScript able to execute on the same origin, or someone with access to the same browser profile, may access this data. Clearing browser data, using another device, or storage corruption can lose it. The application itself openly discloses that cloud sync is not yet supported. This does **not** mean remote users can read another person's browser storage over the network.

**Action:** Keep V1's browser-local mode transparent. Before public multi-user launch, design account-based data isolation, strict server-side authorization, backup/restore, retention and deletion rules. Offer easy backup reminders now; warn users that exported JSON contains private information. Do not treat `.gitignore` or an unpublished GitHub repository as encryption for user data.

#### DF-02 — HIGH (data integrity): invalid existing storage can be silently replaced by sample/default data

**Evidence:** `dist/app.js:79, 86, 95–120`.

When the tasks key exists but contains invalid JSON or a value other than an array, `loadJSON`/the array test falls back to sample tasks. Startup then calls `save()` unconditionally and writes the fallback. This can overwrite the previously stored value instead of isolating it for recovery. Separate `localStorage.setItem` calls also mean partial saves are possible when storage fails or is full. `save()` catches errors and shows a toast, but does not guarantee atomic persistence.

**Action:** Never overwrite malformed persisted records on startup. Quarantine the raw value, show a recovery prompt, validate the entire dataset before writing, and use backup/restore or versioned migrations. Add tests for malformed JSON, storage quota exceeded, partial writes and schema migrations.

#### DF-03 — MEDIUM: import validation is incomplete; overwrite has no recovery/undo

**Evidence:** `dist/app.js:562–588`.

**Good controls:** file-size limit (5 MB), accepted backup versions, basic schema checks for tasks/events/timetable, caps on record counts, and explicit user confirmation before replacement.

**Gaps:** some IDs and nested fields have no size/uniqueness checks; dates and event times are regex-checked but not fully validated as real calendar/time values; `focusLog` minute values have no sensible range; imported task completion histories are not tightly bounded. The importer replaces multiple record groups and calls `save()` without rollback. A storage write failure can result in an incorrect success message or data loss on reload.

**Action:** Add a strict versioned schema with per-field types/lengths/enums, valid date/time checks, unique IDs, nested-array caps and total-record quotas. Validate a fully normalized copy first; preview replacements and require a fresh backup. Apply atomically when a durable storage backend is available and support rollback/recovery.

#### DF-04 — MEDIUM: HTML rendering depends on upstream validation; unescaped dynamic insertions remain

**Evidence:** `dist/app.js:68, 137–165, 228, 309–314`; especially `formatTime` at `dist/app.js:137–142`, and interpolations in `taskRow` at `149–153` and `eventRow` at `164–165`.

**Good control:** most user-authored text (titles, notes, area names, descriptions, provider labels) goes through the `esc()` HTML-escaping helper before being inserted into `innerHTML`. Normal input widgets and the import pathway constrain most time values.

**Gap:** `formatTime()` returns its input directly in 24-hour mode and its output is placed into HTML templates without escaping; a few other dynamic values/classes are interpolated without escaping. The startup path trusts already-persisted browser data more than imported data. With maliciously altered same-origin storage or future untrusted sync data, this could become an HTML/DOM injection path. **We did not establish a currently exploitable remote XSS path through ordinary task creation or the supported backup-import flow.**

**Action:** Escape every dynamic value at its final HTML sink (including formatted time); ideally render user data using `textContent` or safe DOM APIs. Revalidate localStorage records on load and keep identical validation for sync/import/form paths. Add regression tests using harmless HTML-looking strings in titles, notes, times, areas and backup payloads.

#### DF-05 — MEDIUM (integrity/consent): auto-arrange directly changes task schedules, including recurrence templates

**Evidence:** `dist/app.js:489–503`.

Auto-arrange mutates `task.time` and saves immediately after a user clicks the control. It considers timed tasks but does **not** incorporate fixed calendar events or timetable periods as blocked slots. For recurring tasks, editing `task.time` changes the recurring template rather than just a single day's occurrence. The user cannot preview or undo the scheduling changes.

**Action:** Before building Daily Compass, separate recurrence templates from dated planned sessions. Treat calendar events and fixed timetable periods as constraints; propose a plan, show changed slots, require acceptance, and support undo. This is not a credential vulnerability, but is a trust and data-integrity issue.

#### DF-06 — MEDIUM / NOT VERIFIED: live hosting security headers and deployment access control

**Evidence:** `dist/index.html:1–10, 152`; `dist/styles.css:1`. The recovered GitHub repository excludes `.openai/hosting.json` by design.

No Content Security Policy is declared in HTML. A hosting platform may set headers independently; **the actual HTTP response headers, private-site access enforcement, caching behavior and TLS configuration were not inspected in this review**. The CSS requests Google Fonts. The app's JavaScript is served to authorized visitors by definition; privacy of the GitHub repository is not a substitute for secure deployed code.

**Action:** Inspect the actual hosting response before launch. Where supported, configure a carefully tested CSP (taking Google Fonts and inline styles into account), `X-Content-Type-Options: nosniff`, an appropriate `Referrer-Policy`, `Permissions-Policy`, and frame-embedding restrictions; verify HTTPS and site access control. Do not assume these headers are absent just because the HTML lacks them.

#### DF-07 — LOW / privacy: unencrypted downloaded backups and external services

**Evidence:** `dist/app.js:255–273, 480–487, 558–560`; `dist/styles.css:1`.

Backups are plain JSON files containing the user's tasks, events, preferences and focus history. Learning-resource searches take the task topic to third-party sites only when selected. External Google Fonts are requested by the browser; voice capture uses the browser's speech-recognition interface when the user activates it and gives permission, and the browser/provider may process speech according to its platform rules.

**Action:** Add brief, clear privacy disclosures; avoid putting sensitive topic names into third-party links without warning, and consider self-hosted fonts. Provide prominent advice to safeguard exported backup files and avoid shared-computer downloads. Never attach raw user backups to support tickets by default.

#### DF-08 — INFORMATIONAL: recovered deployment assets, not a reproducible source project

**Evidence:** GitHub tree contains `dist/` assets only; no original component source, dependency manifest, lockfile or tests.

This version can be preserved and modified as static HTML/CSS/JS. However, a conventional source dependency vulnerability scan (`npm audit`, lockfile analysis), build reproducibility, CI verification and framework-level server audits are not currently possible from this snapshot alone.

**Action:** Preserve the existing static V1 baseline and original six-commit Sites checkout privately. For V2, establish version-controlled editable source plus automated tests **without replacing or silently rewriting V1**. Do not fabricate a dependency list for V1.

## Positive security observations

- The current GitHub tree contains no `hosting.json`, no `.git` checkout, no local export archive and no environment file.
- A secret-pattern scan of the reviewed current files found no recognizable GitHub/OpenAI/AWS/Google-style API tokens, PEM private-key blocks, JWT-like strings, hard-coded email addresses, or literal password/token assignments. This is **not** proof that no undiscovered secret exists anywhere or in earlier Sites commits.
- Many HTML insertions use `esc()` for user-controlled text; confirmation dialog messages use `textContent`.
- External resource links use HTTPS for static providers and `rel="noopener noreferrer"` with new-tab links; search queries are URL encoded.
- The application has no `fetch`, XHR or WebSocket calls in the reviewed application JS; connected email/calendar/drive accounts are explicitly described as planned rather than live.
- Import is bounded in file size and requires explicit confirmation. Delete task/event/area actions also request confirmation.
- The `.gitignore` excludes local Sites metadata and common credentials while deliberately retaining `dist/` as the V1 code archive.

## Verification limitations

- **Static inspection only.** A safe local browser smoke test was attempted but the test environment blocked browser navigation with `ERR_BLOCKED_BY_ADMINISTRATOR`; no end-to-end browser behavior or exploitability test passed. Do not claim that automated DOM or interaction tests were completed.
- The live Dayframe website was **not** scanned or redeployed, and no production response headers were checked.
- The six-commit private `.sites-checkout` Git history remains on the owner's computer and was not available to inspect for historical secrets or prior defects; the GitHub tag contains a later snapshot, not those six commits.
- No server, authentication integration, payment processing, deployment CI, API, or third-party backend source was included. A dependency CVE assessment is out of scope without a dependency manifest.
- This review is a practical initial assessment, not a certification or assurance of absence of vulnerabilities.

## Security-first completion plan (without disturbing V1)

1. **Keep the `V1.0.0` tag immutable.** Make hardening changes on a separate branch, and test that the existing Dayframe UI and Focus Studio still work.
2. **Fix data-integrity risks before user growth:** validate stored data before startup save; add backup and recovery; strengthen importer schema and rollback handling.
3. **Harden all HTML sinks:** revalidate on load, escape or use `textContent`; create regression tests for malformed local storage and imported data.
4. **Make auto-arrange proposal-based:** protect calendar/timetable and recurring commitments, require approval, support undo.
5. **Verify real hosting controls and privacy statements** before allowing untrusted users or adding integrations.
6. **For future accounts/sync**, design user-level authorization and secure persistence from the start; don't simply publish localStorage objects through an API.

**Decision:** V1 code-preservation checkpoint: **PASS**. Current-file secret-pattern scan: **NO MATCHES**. Public/multi-user security readiness: **NOT YET VERIFIED / HARDENING REQUIRED**. Original website and GitHub V1 release: **UNCHANGED BY THIS AUDIT**.