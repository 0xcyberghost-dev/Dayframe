# Daily Compass MVP — implementation-aware specification

**Status:** Draft for Stage 0 testing; not implemented or user validated.  
**Source:** `dayframe.md`, V1 GitHub `dist/app.js`, security review, and customer/X research.  
**No live-site changes.** Preserve the existing look and Focus Studio.

## Product job

In under a few interactions, answer: **What matters today? Can it fit? What can I do now? What changes if life interrupts?** Dayframe remains universal: no mandatory student/work/cybersecurity defaults.

Experience: **Plan → Execute → Progress**. Principle: **Powerful when needed. Simple by default.**

## Existing V1 reality (checked against `dist/app.js`)

- Tasks are stored at `dayframe.tasks.v1` with `id, title, category, dueDate, time, duration, priority, repeat, reminder, notes, completed, completedDates`.
- Events are stored at `dayframe.events.v2` with `date, time, duration`. Timetable periods are at `dayframe.timetable.v1` with `weekdays, time, duration, showInDay`.
- Areas/categories are stored at `dayframe.areas.v2`; focus history is at `dayframe.focus.v1`.
- The current Auto-arrange mutates tasks' `time` directly (including recurring task templates) and does not block calendar/timetable events. **Do not reuse that behavior as the Compass planner.**
- Records are browser-local. V1 has no server authentication, cloud synchronization, or durable account-level calendar connector.
- The recovered V1 repository contains `dist/app.js`, `index.html`, and `styles.css`, not an independently verified full React source project.

## Screen hierarchy (desktop + mobile)

1. **Today at a glance:** date, known fixed commitments and remaining user-allowed planning window. Never imply external email/calendar access without an actual connection.
2. **Three priorities:** one primary outcome, up to two secondary ones. Editable. If nothing exists, show one fast create-task action and a helpful empty state.
3. **Suggested plan:** clearly labeled **proposal**; card for each existing task with proposed start, duration, reason, and editable time; show unallocated time and break windows.
4. **Plan controls:** Preview → Edit → Accept; alternatively Reject/Keep my day. Provide a clear post-approval Undo.
5. **Start Focus:** one-click jump to the existing Focus Studio for the linked task; do not replace its timer, history or design.
6. **Daily Direction:** optional short guiding principle *grounded in user-selected priorities* (not a generic quote). Examples: protect a predeclared sleep boundary, focus on one achievable task, or celebrate finishing an important activity. Controls: Hide, Edit style, Turn off. No mental-health diagnosis or inferred mood. A rule-based version works offline.
7. **Evening check-in:** optional low-pressure three-question reflection: What moved forward? What should carry over? Was the plan realistic? Not a streak punishment.

On mobile: vertically stacked cards, readable touch targets, priority and "Start" actions near the top; no crowded grids, inaccessible hover actions or forced horizontal scrolling.

## Deterministic planning contract (MVP)

**Inputs:** date + timezone; selected existing task IDs; user-selected allowed planning window; break/rest rules; fixed calendar events; timetable periods designated as fixed; available time; per-task durations or explicit unknown duration status.

**Constraints:**
- No overlap with fixed commitments, personal protected times, or other scheduled tasks.
- Fixed calendar and recurring timetable records never get rewritten by daily planning.
- Do not fill every available minute. An initial buffer such as 10–15 minutes is a tunable test hypothesis.
- Durations that are unknown remain unknown or require confirmation; don't silently invent precision.
- A task with a due date after today may be offered, but deadlines are never altered.
- Recurring template task `time` must remain unchanged. Store day-specific proposals and accepted sessions *separately* by `taskId + date`, without shadow tasks.
- Proposals are **pure drafts** until acceptance. Acceptance is a single user-approved operation with reversible changes.

**Explainability:** Each suggestion shows human-readable reasons such as "due tomorrow," "marked important," or "fits your open 40-minute window." If data is incomplete, explicitly label uncertainty.

**Possible simple ranking for testing (not finalized):** first respect hard deadlines and known fixed commitments; then user-marked importance; then task duration that fits the remaining window. Always permit manual override, and use stable tie breaks. Never use opaque, untestable AI scoring as the source of truth.

## Data-model proposal — additive, not a migration mandate

Keep existing tasks/events/timetable/areas as the canonical records. A future new versioned plan structure may be:

```json
{
  "date": "YYYY-MM-DD",
  "revision": 1,
  "status": "draft",
  "priorityTaskIds": ["existing-task-id"],
  "sessions": [{
    "taskId": "existing-task-id",
    "startsAt": "YYYY-MM-DDTHH:mm",
    "durationMinutes": 25,
    "reasonCodes": ["user-priority"]
  }]
}
```

Store approved sessions in a separate, versioned structure, after the V1 data-preservation issue is corrected. Use stable IDs, migration tests, and time-zone-safe parsing. A deleted task invalidates associated proposals rather than leaving an orphaned duplicate. Reserve real schema choices for Stage 1 source map + prototype observations.

## Essential states

Normal day; overloaded day; disrupted day; empty day; low-energy day only if user voluntarily selects it; offline/unavailable AI; invalid/missing duration; storage failure; recurring-task collision; empty focus history. Errors must not overwrite existing data.

## Accessibility, security and user agency

Keyboard operable, visible focus, WCAG 2.2 AA target, legible contrast, screen reader announcement of proposed changes, reduced motion, no color-only status. No undisclosed model calls or sending private user data to external APIs; future AI server-side only. Always provide review, rejection and undo. Warn before unencrypted export and preserve local backup recovery.

## Acceptance scenarios (tests)

1. Two tasks plus one fixed event: proposed sessions do not overlap.
2. Daily recurring task: approving today's proposed slot does not change the recurring template.
3. User rejects the preview: zero records are modified.
4. User approves and undoes: exact prior approved state returns.
5. Task has no duration: request input or visibly mark unavailable for automatic scheduling.
6. Browser refresh: no duplicate tasks or duplicated plans.
7. No task context: show a simple next step, no nonsensical motivational claim.
8. Overloaded day: planner states capacity exceeded and offers choices, not midnight work.
9. Keyboard/screen reader: priorities and acceptance usable without a mouse.
10. Storage corrupted or full: preserve recoverability; never falsely claim successful save.
11. Focus Studio existing flow and V1 calendars remain unchanged under regression tests.
12. Planner works when AI is unavailable or explicitly disabled.

## Scope gates

**Now:** Stage 0: prototype the screens, interview users, and preserve safe V1 data.  
**After evidence and P0 tests:** Implement a transparent no-AI planner on `develop/dayframe-v2`.  
**Later:** Rescue My Day, Goal Pathways, more themes, genuine integrations, paid AI assistance. These are not MVP promises.
