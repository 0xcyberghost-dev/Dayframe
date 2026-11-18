# Dayframe V2 — Calendar, Timetable, Personalization & Integrations Review

**Status:** Founder feedback captured on 17 November 2026; scope decisions updated after founder review. **Proposal only: no production features changed or deployed.**  
**Source of truth:** `docs/strategy/dayframe.md`; existing V2 static app in `dist/`; product rule **Powerful when needed. Simple by default.**  
**Release guard:** Leave `main`, `V1.0.0`, and live Dayframe Site unchanged until quality gates and explicit deployment approval.

## 1. Calendar — preserve the design, reduce cognitive load

**Keep:** Existing month layout, calm visual language, day selection, and subtle date dots. The V2 code currently renders one **event dot** and one **task dot** when at least one of each exists; the calendar also shows a legend, and clicking a day opens separate Events and Tasks sections.

**Refine after testing:**
- Make the selected date's readable agenda the focal detail: **time → title → type**. Fixed events first in clear chronological order; unscheduled due tasks labelled as due (not pretending they occupy a calendar slot).
- Keep two distinct subtle marker types at most (event/appointment versus important task/deadline). Use a legible legend and full-text tooltips/accessible labels; never communicate meaning through color alone. Do not flood every day with markers for generic recurring habits.
- Group by **Upcoming · Today · Past** or offer **Events / Deadlines / All** only when users need filters. Default to one uncluttered month and a selected-day agenda, not a feature-heavy calendar control bar.
- **Daily Rituals** remains a separate lightweight section in My Day or a future optional Habits area. Do not automatically produce calendar dots for repeating un-timed rituals. Users can explicitly time-block a ritual; that session can then appear as a scheduled calendar item.
- On mobile, the month grid should remain tappable and concise, with selected day's readable list below it, not a squeezed right column.
- Preserve current date navigation, add event/task, editing and persistence; no wholesale redesign.

**Acceptance tests:** 320–390px no clipped text; days with 0/1/5 events readable; event vs deadline distinguishable without color; recurring daily habits don't turn all 30 calendar days into noise; screen reader says date and number/type; event edited once, no duplicate.

## 2. Timetable is OPTIONAL, not for every user

- People in classes, shift-work, recurring workshops, coaching, or appointments may need a repeated weekly grid. Others need only My Day and Calendar.
- Onboarding should not force a timetable or show a blank grid for everyone. Provide `Enable weekly schedule` or `Add recurring commitment`; allow hide/unhide in navigation.
- Timetable is a reusable **recurrence source**, not a second calendar database. A class on Tuesday at 10:00 contributes a fixed commitment to availability; it does not create duplicate tasks.
- Users choose names such as `Classes`, `Weekly schedule` or `Work shifts`. The data model should remain generic.
- On small screens favor **Today / This Week list** with a switch to grid; don't make a seven-column table the only way to read the schedule.

## 3. Course modules and structured timetable import — deferred, not a commitment

**Founder decision (17 Nov 2026):** The current **manual timetable** is sufficient for the core experience. A CSV importer is a **low-priority option for later evaluation**, not an approved V2 deliverable. **Remove PDF, screenshot, image and spreadsheet timetable-parsing ideas from the roadmap entirely.** The application supports **manual timetable entry** and **full Dayframe JSON backup import** today.

**Only if users later demonstrate demand, consider:**
1. Add a simple **CSV import** for timetable/classes (e.g. `subject,day,start,end,location,area`) and a preview of parsed rows before save. Show time-zone assumptions, conflicts, duplicates, invalid dates and confirmation. User can review mapping and undo.
2. Add **.ics calendar import/export** for standard event calendars, with a safe review screen. Distinguish actual scheduled meetings from unscheduled tasks.
3. Optional **Course/Module** record for learners: module name/code, linked classes, deadlines, resources, goals; other Areas do not show course-specific UI. This does not depend on CSV import.

**Data safety:** Import staging first, size and schema limits, duplicate detection, cancellation, rollback, opt-in account synchronization, no automatic hidden external parsing or uploading private files.

## 4. Calendar, mail and other integrations

The current settings screen correctly says **background reminders and email/calendar synchronization are not yet available**. It shows Email/Calendar/Drive as **future opt-in connections**.

**Order:** Manual input and reliable planning → secure accounts and ownership rules when needed → optional simple CSV/ICS import **only if user demand warrants it** → opt-in calendar read-only OAuth → optional explicit-email-to-task/event preview and approval. Do not let integrations delay Daily Compass.

**Email principles:** Never automatically scan all messages by default or create tasks from every email. Prefer explicit forwarded/shared text or user-submitted extracts first. Gmail read scopes can be **restricted** and public apps may need OAuth verification and external security assessment; evaluate compliance and cost before any automatic inbox feature. Store the minimum necessary metadata, encrypted as appropriate, and allow unlinking/deleting.

## 5. Accounts and user-defined Areas

**V1/V2 status:** Current code stores a browser-local data model; it does **not** implement individual online accounts or cross-device sync.

**Proposed onboarding:** One optional starter question, `What would you like help with?`, showing selectable starter Areas (e.g. Learning, Everyday life, Work/projects, Wellbeing) plus `Create my own` and `Skip`. Avoid classifying users from undisclosed personal data or assuming every user is a student. Keep starter suggestions editable and dismissible.

**Area behavior:** Shared task/event/goal/resource records with optional capabilities:
- Learning: subjects/modules, study blocks, deadlines, resources (only if enabled).
- Work/projects: milestones, client deadlines, focus sessions (only if enabled).
- Life admin: appointments, errands, reminders (only if enabled).
- Wellbeing: optional routines and rest (never forced into every calendar day).

The goal is **one consistent Dayframe**, not four separate applications. Progressive disclosure reveals tools when a user elects to use them. Avoid mandatory 10-question onboarding.

**Auth implementation gate:** Choose managed auth/DB only after security review. For multiuser accounts require stable `user_id` ownership on records and database-enforced access controls (for example, PostgreSQL row-level security with policy tests); client-only filtering is insufficient. Provide user export, account deletion, secure migration from localStorage after explicit consent, and clear sync/error states.

## 6. Availability, time zones, and reliability

- **Available time** means the user's chosen planning window **minus fixed commitments, protected rest, and already scheduled activities**. A task due Tuesday does *not* automatically occupy an appointment time.
- The app currently displays the browser's detected IANA time zone. If the device is in Nigeria it typically reads **Africa/Lagos** (UTC+01:00). It must not assume all customers use Lagos time.
- Future accounts should have an editable preferred time zone. Store an event's actual time with its zone/UTC instant and keep date-only tasks as date-only, so travelers and daylight-saving regions do not shift events unexpectedly.
- **Reliability/uptime** is distinct from calendar availability. Plan for PWA offline task capture, queue/retry, visible sync state, backups, monitoring, and never claiming a save succeeded until persisted. Start with deterministic planning; do not add an AI call to each screen.

## 7. Affordable stack, without rebuilding the existing app

**Current state:** A static HTML/CSS/JS application, with browser localStorage; no verified backend or authentication.  
**First:** Harden current code and complete real-browser testing; modularize gradually and keep V1's existing UI. Do not start a new React or Next.js app merely for fashion.

**Provisional recommendation for first account-enabled beta (not an implementation decision today): Firebase Authentication + Cloud Firestore on the Spark plan**, alongside the existing static JavaScript frontend. It requires no payment method, supports the user's prior Firebase experience, and does not have Supabase Free's inactivity-pausing risk. Design all collections with server-enforced security rules keyed by authenticated user ID, least privilege, rule unit tests, export/restore and explicit local-to-account data migration. **Limitations:** Firestore is document-oriented (less natural for complex relational queries); Spark quotas and some advanced backups/backend features require billing. Do not connect it to the live Dayframe site yet.

**Alternative:** Supabase Auth + PostgreSQL if relational modeling becomes the dominant need or a paid always-on hosting tier is affordable. The free plan may pause low-activity projects and does not include automatic backups. Both providers' quotas and policies must be rechecked before implementation. Never embed server secrets in public JavaScript.

**Resource constraint:** Windows 11 with 16 GB RAM, <20 GB free storage, free-tier-only budget, 5–10 hours/week. Avoid VMs, Docker, and heavyweight builds for this phase; no billing-dependent AI or Gmail API implementation until cost/consent is clear.

## 8. Proposed order, consistent with `dayframe.md`

1. **P0 Trust:** Real-origin tests, storage recovery, two-tab errors, legacy backup import, accessibility/mobile checks.
2. **Stage 0 research:** 10–15 actual people (the founder's prior 12 profiles were simulated), focusing on readability and whether timetable should be visible.
3. **Stage 1 UX refinement:** Simplify calendar month/agenda/dots and opt-in weekly schedule; document event/task/habit types.
4. **Stage 2 core planning:** Finish review, accept, undo and persistence for Daily Compass, with no duplicate schedules.
5. **Later, optional and behind gates:** secure accounts and migration with rules; course module options for Learning; evidence-led CSV or ICS import (neither is promised); and only then read-only external calendar integrations / explicit email-driven capture. No PDF/image/screenshot timetable parsing.
6. **After retention evidence:** Advanced Rescue My Day, Goal Pathways and paid AI assistance (following dependencies in the original roadmap).

**No new feature described here should be presented as implemented.** Ask users to test calendar clarity on phone first, and change the design only when the prototype remains readable and trustworthy.

## 9. Founder-confirmed scope guard (17 Nov 2026)

**In scope now:** P0 reliability, smaller and more readable Calendar selected-day agenda (keep visual design and subtle dots, remove routine noise), optional timetable entry, and a simple Daily Compass that goes from priorities → review → Focus Studio. Continue actual-user testing.

**Explicitly out of scope for now:** timetable-file importer as a committed feature, timetable parsing from PDFs/images/screenshots/spreadsheets, Gmail inbox scanning, automatic external calendar updates, advanced onboarding, new backend migration, and expanding Goal Pathways before Daily Compass is dependable.

**Database candidate:** Firebase Auth + Firestore Spark for the initial secure-account beta, conditional on security rules, budget/quotas, data migration and real user demand. Supabase retained as fallback for future relational requirements.

**Review discipline:** Record new ideas in a parking lot, do not interrupt the agreed Stage 0/1 quality gates to implement them. Only promote an optional idea after user evidence, clear success criteria and founder agreement.
