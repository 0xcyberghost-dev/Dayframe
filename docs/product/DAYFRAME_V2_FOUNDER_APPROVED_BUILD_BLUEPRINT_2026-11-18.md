# Dayframe V2 — founder review, build blueprint and acceptance gates

**Date:** 18 November 2026  
**Status:** Founder authorized development after full page-by-page review; this document defines the build sequence.  
**Branch:** `develop/dayframe-v2` — draft PR #1. **Do not touch `main`, `V1.0.0`, or the live Sites deployment without separate approval.**  
**Principle:** **Powerful when needed. Simple by default.**  
**Core loop:** **Plan → Execute → Progress.**  
**Product:** Universal personal planning and growth, not a cybersecurity-specific app.

## Product contract and language

- **My Day** answers: *What do I need to do?*
- **Daily Compass** answers: *What matters most today, and how can I make progress?*
- **Calendar — Month** answers: *How is my time organized?*
- **Calendar — Upcoming / Next 14 Days** answers: *What is approaching and what might need preparation?*
- **Timetable** answers: *What are my repeating weekly commitments?*
- **Focus Studio** answers: *How can I work on one thing and record genuine effort?*
- **My Areas** answers: *How do I organize different parts of my life?*
- **Explore & Learn** answers: *What trustworthy opportunities might help me grow?*
- **Personalization Center** answers: *What should Dayframe use to tailor suggestions?*
- **Workspace** answers: *How are my responsibilities progressing across areas?*
- **Settings / Preferences & Data** answers: *How should the app behave, and how do I control my data?*

No interface may mislabel a count, imply an unverified capability, treat a focus session as proof of task completion, or silently overwrite a user's fixed commitments.

## Page-by-page founder decisions

### My Day / Daily Compass — major usability refinement
- Preserve the existing agenda and design. Remove or replace misleading seeded example task “Choose my top three priorities” as a default suggestion, **without deleting existing user-created records**.
- Unfinished does **not** mean important. Users explicitly select **0–3 priorities**; selection persists per selected date and is immediately visible as **My priorities today** with **Start working**, **Find time** and **Remove priority** actions.
- Priority selection is not equivalent to scheduling. **Find time** optionally previews realistic slots around fixed calendar events, timetable periods and other timed tasks; user reviews and approves. Keep existing separate, reversible `dayframe.plans.v1` model as a safe foundation.
- **Start working** opens Focus Studio with the linked task selected; do not start timer automatically.
- Daily Direction gives only actionable, accurate, opt-out guidance based on known dates, times and selected priorities. Do not pressure users to keep working when essential priorities are complete.
- Reduce duplicated lists and unclear “Plan my day” CTA; distinguish **Add a task**, **Choose priorities**, and **Find time**.

### Calendar & Upcoming — same records, distinct presentation
- Preserve the existing month grid, dots, selected-date schedule and **To-dos due** flow.
- Consistent indicators: **amber/yellow event**, **purple scheduled task**; accessible shape/label distinctions remain.
- **Choose priorities** jumps directly to the priority selector for the **selected** day.
- One Calendar page offers **[Calendar] [Upcoming — Next 14 Days]**. Month is default; Upcoming is a chronological *presentation* of the next 14 days, NOT another calendar grid. Remove separate Upcoming sidebar entry **only when tested**.
- Same canonical task/event records in both views. Date-scoped tasks and events within the window must appear in Upcoming without being recreated. Explicitly communicate the 14-day window and when items outside it are not shown.
- Upcoming should highlight approaching deadlines/commitments and present actions **only when grounded in user-provided data**. Avoid generic lists or unsupported inferred preparation tasks; do not repeat all daily rituals 14 times.
- Investigate founder-reported issue: entries appear in Calendar but not Upcoming. **Root cause not yet verified**. Cover filtered state, date boundaries, recurring tasks, save outcome, navigation and reload.
- Success notifications require confirmed successful storage, not merely invoking save.

### Timetable — keep the design; strengthen validation
- Keep 7-day weekly layout and **Add period** primary action. Remove prominent global **New task** from this workflow.
- Block exact duplicates for same normalized subject, weekday(s) and start time; edits must not collide with themselves.
- Warn about overlapping commitments (including shared weekdays and partial overlaps); offer **Change time** or **Keep both** for non-identical overlaps.
- Display exact start times accurately; verify stacking and narrow/mobile screens.
- Maintain **Show in My Day** integration; timetable periods are not automatically duplicated as tasks.

### Focus Studio — preserve design and completed-session history
- Keep timer, presets, pause/reset and existing history intact.
- Priorities from Daily Compass should be listed first in task picker; existing **An open work session** remains.
- Completing a session records time, **not** completion of the task. Offer contextual next actions: **Mark task complete**, **Continue**, **Take a break**.
- Check behavior of interruptions/partial sessions; never claim full 60 minutes for 40-minute work.
- Remove or substantially de-emphasize global **New task** in focus flow; preserve low-distraction capture separately if useful.

### Explore & Learn — improve existing UI rather than remake it
- Personalize based on *explicitly chosen* onboarding interests/goals, learning preferences and user-correctable progress; one unrelated task must not permanently label an interest.
- Cybersecurity, TryHackMe, Hack The Box and PortSwigger are **reference examples for one user, not default subjects for everyone**.
- Universal trusted-source discovery: compare up to a small relevant provider set by topic, difficulty, prerequisites, cost, availability, time fit and safety; show direct verified links and why recommended. Track seen/saved/started/skipped/completed to avoid duplication.
- Existing **Search web** opens external provider choices; label accurately until real cross-source discovery exists.
- Current **Add 20-minute habit** silently seeds **Language practice — 20 minutes** as a daily unscheduled task. Replace with user-configurable **Create learning routine** using the **existing recurring-task model**, no duplicate task system; review before saving and offer to reuse matching tasks.
- Add resource-to-My Day-to-Compass-to-Focus handoff. Later: optional sourced industry news, career/job recommendations with checked eligibility/links, daily briefings and scheduled backend refreshes; never imply these already exist.
- Keep core planner usable without AI, external services or paid integrations.

### My Areas — task organization plus meaningful context
- Preserve custom named/colored Areas, goal text, area-specific lists, simple suggestions and page design.
- Creating in an Area preselects its category; My Day still permits quick capture.
- Keep **one primary Add task** action in the Area, remove unnecessary duplicate controls.
- **Total tasks:** distinct tasks in Area. **Completed today:** explicitly define recurrence and completion. **Next 7 days:** currently counts occurrences (one daily task may count seven); rename/explain and distinguish outstanding vs completed, timed vs untimed.
- **Coming up:** currently shows task occurrences only although text says “what is already on your calendar.” Relabel or, after data-model design, optionally associate events to Areas and include them. Avoid six identical recurring entries when one next-occurrence summary would communicate more.
- “Ideas to get started” currently uses templates/area-name keywords; make suggestions more relevant with explicit user consent, not unverified interest inference. No silent task creation.

### Workspace / Preferences & Data
- Keep Workspace as lightweight overview, not Settings or default main landing. **My Day** remains the natural entry.
- Clarify that **Tasks with progress** currently means tasks with a recorded completion, not partial Focus progress. Clarify **Calendar events** total vs **Upcoming events** future-only.
- Keep Preferences & Data visual design. Clock format, automatic local timezone, optional *while-open* browser reminders, local backup export/import already exist; preserve and test.
- Email, external Calendar/Drive, cloud sync, background notifications remain **planned**, never pretend connected.
- Add optional **Settings → Personalization Center** with editable interests, skill-specific levels, learning formats, goals, availability, recommendation opt-in/out and explicit correction of inferred interests. Keep onboarding **progressive**, short and skippable.

## Engineering invariants and trust gates

1. **Data authority:** One canonical task/event per activity; multiple views reference that same record. No duplicate shadow tasks for focus, calendar proposals, recurring sessions or learning routines.
2. **Transactional writes:** `save()` returns success/failure. Creation/edit/delete/completion/schedule confirmation only reports success **after** positive return. On failure show accurate error and preserve data, modal state and recovery path. Never misleading “Added” toasts.
3. **Calendar accuracy:** Explicit local-date semantics; cross-month/year 14-day windows, event/task recurrence, no silent filtering from unrelated UI state.
4. **Scheduling:** Fixed commitments protected; conflicts communicated; no auto-published times, review-before-accept, undo.
5. **Accessibility / mobile:** Touch controls on narrow phones, no horizontal overflow except intentional timetable scroll, keyboard support, text labels alongside color.
6. **Privacy:** Browser-local data acknowledged; backups before migration; no unapproved external calls or credential handling; no live Site deployment.
7. **Validation evidence:** Automated syntax, Node tests, isolated Playwright UI smoke, real-localhost storage/reload/quota tests, and founder's own manual device checks.

## Sequenced implementation

### V2.1 — Reliability and clarity **(start here)**
1. Preserve baseline sha/branch/draft PR; record this blueprint.
2. Prevent false save-success messages; test task/event creation under normal and failing storage, including reload.
3. Reproduce and correct Upcoming missing items; add 14-day cross-view regression fixtures, across month/year boundaries, filtered state and reload.
4. Implement Calendar **Calendar / Upcoming — Next 14 Days** switch while preserving exact month design, remove redundant Upcoming sidebar entry after checks.
5. Event vs task markers; fix selected-date Choose priorities target; reconcile date scoping.
6. Timetable duplicate/conflict checks, warning behavior, time labeling.
7. Clarify Area/Workspace counts and Coming up; remove duplicate contextual New Task buttons without removing quick capture.
8. Mobile and accessibility regression. Do **not** merge `main` or deploy.

### V2.2 — Connected action loop
1. Immediate persisted priorities independent of optional time planning; clear action cards.
2. Connect priority → Focus Studio → honest completion state and history.
3. Contextual Daily Direction; integrate with Area task creation and selected dates.
4. Progressive onboarding + editable Personalization Center; user-controlled data.
5. Configurable learning routine through existing recurring task creation.

### V2.3 — Intelligent discovery (staged, not part of initial repair)
1. Small curated cross-domain resource catalogue with direct source links, skill/goal filtering and history.
2. Availability/source verification, user feedback and personalized recommendations.
3. Optional field-specific news, jobs/skill gaps and proactive briefings **only after** dependable permitted sources, cost assessment, scheduled infrastructure and separate founder approval.

## Acceptance gates for the first coding slice

- Seed a fictional task and event for tomorrow: both appear in their selected Calendar day and Upcoming (next 14 days); no duplicate record.
- Create task/event using UI: success message only when write succeeds and item survives reload; simulate quota/journal failure: no success message, previous data preserved, recovery shown.
- Existing My Day, Focus Studio, Timetable, Areas and backups still render and function.
- No change to `main`, `V1.0.0` or the live Site; draft PR stays unmerged.
- CI results linked before founder is asked to playtest. Distinguish automated results from founder approval.

## Status and open judgments

- User testing is founder-led internal alpha, **not** evidence of a public beta or validated market demand.
- Actual cause of Upcoming's founder-reported empty list is unconfirmed until reproducible.
- Association of Calendar events to Areas is **proposed**, not an existing property.
- Career/jobs, live resource discovery and scheduled updates require external information, privacy and operational design. No promise of live capability before implementation.
- Every change remains reviewable on development branch; founder approves merge/deployment separately.
