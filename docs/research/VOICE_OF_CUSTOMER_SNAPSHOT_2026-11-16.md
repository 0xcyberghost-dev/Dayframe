# Dayframe — Stage 0: Voice of Customer & Competitor Research
**Date:** 16 November 2026  
**Status:** Preliminary qualitative research; not representative market sizing or validated product–market fit.  
**Reference strategy:** `dayframe.md` — *Plan → Execute → Progress*, Stage 0 interviews and clickable Daily Compass prototype.  
**Product:** Dayframe — Your Daily Command Center. Existing V1 must remain unchanged during research.

## Executive conclusion
The strongest preliminary opportunity is **a calm, reliable, realistic planner that combines commitments, priorities, an easy start to work, and recovery when the day changes**. Competitors already implement scheduling, AI briefings, habit blocks, and focus features; Dayframe should compete on trustworthy execution and continuity rather than an expanding feature list.

**Important limitation:** This pass examined publicly searchable user forums, app reviews, and vendor feature-request boards. A directly authenticated X/Twitter connection was unavailable, and X's live search could not be retrieved; **no claim is made about current X engagement, like counts, reposts, or X-specific sentiment**. Separate X analysis remains an outstanding research task.

## Market signals — public evidence

| Signal | Evidence from public users | What Dayframe should test | Caveat |
| --- | --- | --- | --- |
| People want clarity without more admin | A 2025 multi-app tester praised Sunsama's design but questioned its price; found Akiflow's calendar useful yet felt tasks got lost. Another 2026 discussion describes abandoning tools because maintaining them became work. | A sub-2-minute optional morning plan, obvious priorities, one-step start, low-friction capture. | Selected comments; not population statistics. |
| Flexible planning is better than blind auto-scheduling | A Sep 2026 discussion described the pain of shifting a day after a 20-minute delay; another commenter notes that conflicts with fixed meetings force an explicit choice about what drops. | 'Rescue My Day' previews alternatives and preserves non-movable commitments; user approves changes. | Users have different tolerances for automation. |
| Both automation and conscious planning have fans | Sunsama gets praise for intentional daily ritual; Reclaim for protected focus time and automatic moving of flexible tasks. Some reviewers dislike manual planning, others dislike algorithms owning their calendars. | Optional modes: guided / flexible, not a single mandatory workflow. | Contradictory preferences indicate segmentation, not failure. |
| Reliability and usable mobile matter | Sunsama's public feature-request board records Android slowness, missing tasks, and cross-device timer sync complaints (2025–2026). A multi-app review criticized Akiflow mobile reliability. | Prioritize safe state persistence, offline-friendly interactions, mobile usability, transparent sync state before fancy AI. | Complaints may not represent current product releases. |
| Personal life does not fit work-calendar assumptions | Sunsama users requested a separate personal shutdown/planning flow and per-context workload thresholds. Student users describe juggling classes, work, volunteering, and deadlines. | User-defined My Areas; protect work/study/family/sleep time; contextual daily capacity. | Test applicability outside work-focused power users. |
| People want progress toward goals, not just checkboxes | A 2026 planner discussion specifically requested calendar connection and feedback on goal pursuit; Sunsama requests discuss long-term project/goal planning. | Link Area → Goal → Milestone → Task → Focus Session, with sensible weekly reflection. | A feature request is not willingness to pay. |
| Price and the free baseline are sensitive | Public posts repeatedly cite Sunsama/Akiflow/Motion expense. A separate iOS app named DayFrame drew a review complaining about restricting time-duration controls to paid users. | Keep basic tasks, calendar, focus and data export free; validate advanced paid value. | Do not set price from anecdotes alone. |

## Competitor snapshot

### Sunsama
**Appreciated:** calm interface, intentional planning, timeboxing, daily review and integrations.  
**Criticisms:** pricing, manual steps, Android performance and synchronization, friction when setting dates.  
**Current competitive response:** Sunsama's Oct 2026 changelog describes new AI-connected tools, more expressive integrations, autoplan review, explicit receipts, and undo. We cannot claim AI plus undo is unique to Dayframe.

### Reclaim.ai
**Appreciated:** automated focus protection, habit scheduling, task time blocking, conflict adaptation.  
**Criticisms in community comparisons:** feels calendar/work-centric, with gaps for broader task or note workflows.  
**Current competitive response:** Reclaim's official docs describe AI scheduling agents, approval flows, priorities, buffer blocks, habit handling, and changing calendar constraints. Dayframe should not present automatic rescheduling as novel.

### Akiflow
**Appreciated:** quick capture, multiple integrations, calendar-centric workflows.  
**Criticisms:** price, mobile task visibility/reliability, some user-reported support frustrations.  
**Current competitive response:** Akiflow's Aug 2026 changelog reports mobile calendar and reliability work; older complaints should not be treated as permanent issues.

### Motion
**Appreciated:** automatic calendar scheduling, a clear preplanned day.  
**Criticisms:** cost, control, complex setup, too many auto-generated blocks for some lifestyles.  
**Competitive implication:** target the user who wants intelligent assistance but insists on final control.

### Todoist / TickTick / other low-friction tools
**Appreciated:** fast capture, simple task handling, lower cost, flexible lists.  
**Potential gap to validate:** turning a list into a realistic, sustainable day without tedious manual calendar work. Some users prefer plain lists and will not want Daily Compass at all.

## Personas to test (hypotheses, not established segments)
1. **Students + independent learners:** fixed class times, changing deadlines, limited available time, need to see which study action matters today.
2. **People managing everyday life alongside goals:** errands, appointments, recurring duties, family commitments, changing time and energy.
3. **Independent professionals / creators:** several ongoing outcomes, tasks spread across personal and work areas, concentration time, shifting requests.

Dayframe should remain universal; none of these is a hardcoded default identity.

## Product opportunities ranked for validation

**P0 — Reliability and trust:** repair any V1 data-loss risks; preserve data/export; verify cross-device strategy; accurate dates and recurring tasks; transparent error handling. Reliability is the prerequisite for recommendation features.

**P1 — Daily Compass MVP:** explain available time; show a maximum of 1–3 editable priorities; offer a feasible proposed plan, clear reasons, accept/edit/reject; allow 'Start Focus' on existing tasks. Must work without AI.

**P2 — Day recovery:** user-triggered 'I have 30 fewer minutes' or 'Something came up' with fixed events preserved and a preview showing what moved or was deferred; undo after approval.

**P3 — Goal linkage and measured progress:** connect goal/milestone/task/focus; weekly reflection. Avoid turning every aspect of life into a gamified score.

**Not now:** general AI chat, autonomous agents, voice-driven planning, deep enterprise integration, team collaboration, or large content marketplace, unless Stage 0 reveals strong demand.

## Proposed Stage 0 test protocol (aligned with `dayframe.md`)
- Recruit **10–15 interviewees** across the three hypothesized groups, including mobile-first and low-bandwidth users.
- Ask for last week's actual workflow, not feature wish lists: *What did you plan? What slipped? Which app did you open? How did you recover? What did you abandon?*
- Show the same clickable Daily Compass prototype for a normal day, busy day, and disrupted day. Ask people to plan a real day and respond to an interruption.
- Capture task-completion and setup friction, number of actions before starting a real task, confusion about proposed time slots, and trust in the planner.
- Follow with a lightweight seven-day pilot, protecting user privacy and asking permission for telemetry. Verify whether people use it without reminders, prefer it to their current process, and miss it if unavailable.
- Document evidence using a research log: exact URL/date, platform, competitor, firsthand experience or promotional claim, sentiment, concrete pain, likely user segment, and product hypothesis. Do not interpret likes as a representative population sample.

## X/Twitter-specific follow-up
Authenticated access to X posts and live engagement analytics was **not** established during this pass. Public X search page access was blocked in the available browsing environment. Do not report invented X like counts or engagement percentages. An authorized X API or connector, or user-supplied public post links/exports, would allow a second pass. Suggested X advanced search filters include `since:2026-01-01`, `until:2026-11-17`, `filter:replies`, and `min_faves:10` for queries including `Sunsama`, `Reclaim`, `Akiflow`, `Motion`, `Todoist`, `daily planning`, `reschedule`, `too expensive`, `mobile app`, `calendar`, and `overwhelmed`. Separate organic users from creators/affiliates and official brand accounts. Do not scrape against platform terms.

## Naming/brand-discovery issue
An unrelated iPhone app is listed in Apple's App Store as **“Daily Planner - DayFrame”** (Fifty Two Fifty, LLC), with release history beginning in September 2025. This establishes an **existing same-name use in a closely related product category**; it does not by itself prove trademark infringement. Conduct a brand, app-store, domain, and relevant trademark clearance review **before public launch or marketing investment**. Preserve the working project name in the code for now; do not rename without an informed decision.

## Research sources (public URLs checked Nov 16, 2026)
1. Public community multi-app review (Apr 29, 2025): https://www.reddit.com/r/ProductivityApps/comments/1kajjn2
2. Planner-vs-task workflow analysis (May 6, 2026; author disclosed affiliation): https://www.reddit.com/r/ProductivityApps/comments/1t59dx1/
3. Comparing productivity tool friction (May 10, 2026): https://www.reddit.com/r/ProductivityApps/comments/1t99fbq/
4. Motion alternatives (Sep 13, 2025): https://www.reddit.com/r/UseMotion/comments/1ng042a/
5. 20-minute delay and rescheduling friction (Sep 10, 2026): https://www.reddit.com/r/ProductivityApps/comments/1wcjarl/
6. Sunsama mobile performance complaints (2025–2026): https://roadmap.sunsama.com/improvements/p/android-app-performance
7. Sunsama community feature requests, including personal planning and workload rules: https://roadmap.sunsama.com/improvements?category=daily-planning
8. Sunsama Oct 2026 product updates: https://roadmap.sunsama.com/changelog
9. Reclaim current planning product docs: https://help.reclaim.ai/en/articles/15280604-reclaim-2-0-faq
10. Reclaim habits/tasks/focus explanation: https://help.reclaim.ai/en/articles/11325700-habits-vs-tasks-vs-focus-time-when-to-use-each-in-reclaim
11. Akiflow Aug 2026 changelog: https://akiflow.featurebase.app/changelog
12. Students managing planners and changing commitments (Oct 16, 2026): https://www.reddit.com/r/productivity/comments/1x7e9sl/
13. App Store 'Daily Planner - DayFrame' listing: https://apps.apple.com/us/app/daily-planner-dayframe/id6747927738
14. X advanced search syntax: https://help.x.com/en/using-x/advanced-xpro-features
15. Sunsama App Store reviews: https://apps.apple.com/us/app/sunsama/id1475755747?see-all=reviews

## Decision gate
**No major V2 feature build until:** V1 recovery and security review are documented; high-risk local-data integrity issues are addressed on a separate branch and tested; Stage 0 users validate that Daily Compass reduces planning friction; the shared data model is mapped to the actual V1 source. Keep `V1.0.0` immutable and do not redeploy the live Site without explicit approval.