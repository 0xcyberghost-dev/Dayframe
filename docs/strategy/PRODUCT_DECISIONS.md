# Dayframe V2 — product decisions and source of truth

**Status:** Proposed product direction; customer validation outstanding.  
**Baseline:** Private GitHub release `V1.0.0` at `c2ab2681`. Never rewrite that tag or edit the public/private Sites deployment without explicit approval.  
**Primary strategy:** `dayframe.md` (founder-supplied, 16 Nov 2026).  
**Core loop:** **Plan → Execute → Progress**.  
**Product positioning:** **Dayframe — Make today count.**  
**Experience principle:** **Powerful when needed. Simple by default.**

## What we agreed

Dayframe remains a **universal** personal planner. It must not assume every user is a student, professional, cybersecurity learner, or parent. Users choose their own Areas and commitments.

Build the *first exceptional experience* around **Daily Compass**, using existing Tasks, Calendar, Timetable, My Areas, and Focus Studio as the foundation. **Daily Direction** is a small, optional part of Compass: relevant, nonjudgmental guidance based only on user-provided context, not generic motivational quotes or inferred mental states.

**Goal Pathways** (Area → Goal → Milestone → Task), **Rescue My Day** (consent-based recovery), and **Theme Studio** follow in the agreed order as the evidence and technical foundation allow. Theme options should include accessibility, light, dark, and system modes.

Do not design the app as "ChatGPT inside a to-do list." Deterministic logic owns dates, time zones, recurrence, capacity, conflicts, persistence, and safe changes. AI, if added later, only proposes and explains; a human reviews and accepts changes.

## Customer evidence incorporated

The founder shared public X posts, screenshots, replies, and search results about Sunsama, Motion, Akiflow, Todoist, Google Calendar/Tasks, and people who avoid or abandon digital planners. Previous public-source research is in `DAYFRAME_STAGE0_VOICE_OF_CUSTOMER_2026-11-16.md` (research snapshot; findings are hypotheses).

| Theme | Evidence observed | Design response | Confidence / caveat |
| --- | --- | --- | --- |
| Planning overhead and tool fatigue | People describe switching among Notion/Todoist/TickTick, spending effort configuring apps, and returning to paper. | First useful action without elaborate onboarding; progressive disclosure. | Repeated qualitative signal, self-selected posts. |
| Price sensitivity | Sunsama and Akiflow price complaints; some users switch for cheaper plans. | Useful free planner; test Pro willingness to pay later. | No verified price elasticity yet. |
| Consolidated context | Sunsama user welcomed GitHub/Trello/Asana/Gmail/Slack as task sources; others want separated life lists and one upcoming view. | One day view over existing records; user-defined My Areas. | Do not rush into six integrations. |
| Calendar + tasks | Akiflow users praise time blocks, and a switcher missed separate tasks vs fixed events. | Clearly distinguish flexible tasks, booked sessions, fixed commitments. | Competitors already provide some of this. |
| Trust and mobile | An Akiflow switcher cited price and inadequate mobile experience; Motion switcher cited bugs/UX; Sunsama users have mobile complaints. | Reliable data handling, mobile-first layouts, reviewable scheduling, undo. | Specific dated reports, not current market-wide verdicts. |
| Fast capture and simplicity | Todoist praised for lightweight cross-platform use; Raycast Todoist-extension comment requested upcoming visibility. | One-step capture, immediate upcoming view. | Do not misattribute extension gaps to Todoist. |
| Personal guidance | Founder’s example: guiding principles that balance important work, learning and sleep. | Optional Daily Direction linked to actual priorities and protected rest. | Product hypothesis to test. |

**Evidence quality rule:** Brand posts are marketing; user replies are anecdotal; a 2019/2022 complaint is historical and must not be advertised as a current defect. Engagement is not prevalence. Do not invent X sentiment percentages or claim we have authenticated API access.

## Release priorities

- **P0: Trust and V1 data integrity.** Investigate and fix malformed stored-data overwrite, validate imports, safe HTML rendering, and privacy/data-export warnings with regression tests on a development branch. Current V1 stores data in browser localStorage; no account/sync system should be claimed.
- **Stage 0: Research and test.** Recruit 10–15 users across multiple life contexts. Observe real planning behavior; test an isolated, clearly marked clickable Daily Compass prototype. Do not call this *customer validated* before tests.
- **Stage 1: Planning foundation.** Map existing fields and define source-of-truth rules, capacity, fixed commitments, recurrence handling, and independent persistence of approved plans.
- **Stage 2: Daily Compass MVP.** One to three editable priorities; transparent availability; reviewed time-block proposal; fast Focus Studio start; optional Daily Direction; mobile and no-AI baseline.
- **Stages 3–4:** Rescue My Day, then Goal Pathways.
- **Stage 5:** Monetization based on retention and costs, not assumptions.

## Non-goals for now

No autonomous agent, unapproved calendar edits, cross-app synchronization claims, forced onboarding questionnaire, team collaboration, elaborate gamification, or automatic guilt/streak penalties. Do not fill every free minute. Do not move recurring-task templates while proposing a one-day plan.

## Decision gates

1. Verify every code change against baseline V1 and retain rollback path.
2. Finish high-risk preservation/data-integrity work and test corruption, failed saves and import recovery.
3. Complete Stage 0 observation; record what users did and where they struggled.
4. Refine the UX specification based on observations; implement MVP on `develop/dayframe-v2` only.
5. Obtain founder approval for substantial costs, account-data architecture changes, branding, or **any** public/live deployment.

## Extra ideas to test, not automatically build

- **Attention budget:** show whether today's proposed work fits the user-selected available time, with deliberately unfilled breathing room.
- **One smaller step:** when a task is repeatedly postponed, offer a user-approved 10–20 minute starter session rather than motivational pressure.
- **Plan confidence:** label estimates as "duration unknown" or "fixed event unverified" instead of projecting false certainty.

The key success measure is **time saved between opening Dayframe and beginning meaningful work**, not the number of AI messages or feature tiles.
