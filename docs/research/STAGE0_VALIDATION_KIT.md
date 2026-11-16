# Dayframe — Stage 0 customer validation kit

**Status:** Ready to use; **no interviews completed yet**.  
**Research questions:** (1) What makes daily planning feel like work? (2) What happens when the plan slips? (3) Does a transparent proposed day help people start sooner than their current method?

## Who to recruit

Aim for **12 interviews** (acceptable range 10–15):
- Four students or independent learners who balance deadlines and non-study commitments.
- Four people managing everyday tasks, routines and personal goals.
- Four independent workers/creators/professionals managing changing commitments.

Include mobile-first, budget-conscious, different time-availability patterns, and people using paper or built-in calendar apps. Don't require existing Dayframe use or AI enthusiasm. Participation is voluntary; avoid collecting unnecessary sensitive personal data.

## Interview script (25–35 minutes)

1. "Walk me through the last day you intended to organize. What did you use?"
2. "Show or describe how a task enters your system, from remembering it to setting a time."
3. "When did you last miss a planned task? What happened next?"
4. "What do you check first when you start a day? What gets ignored?"
5. "Which commitments cannot move? Which tasks can move?"
6. "What do you do when a task turns out to take twice as long?"
7. "What is the most frustrating part of your current tools? When did it occur?"
8. "What do you like enough about your current approach that you would not want to lose?"
9. "How do you know you're making progress toward a larger goal, if at all?"
10. "Have you tried and stopped using a planning app? What made you stop?"
11. "How much time do you typically spend planning before you begin actual work?"
12. "Would you be comfortable testing a prototype with *fictional* tasks? You can skip any question."

Avoid leading prompts ("Wouldn't AI rescheduling be amazing?"), price anchoring, or asking for passwords, work credentials or personal calendars.

## Clickable-prototype observation tasks

Use **illustrative tasks only** unless a participant explicitly consents otherwise.

| Scenario | Participant task | Observe |
| --- | --- | --- |
| Normal day | Select the top one to three priorities and start one activity | Number of actions, time-to-first-task, labels misunderstood |
| Busy day | Fit work around two fixed commitments and an explicitly protected break | Whether users notice unrealistic load, collisions, or missing time |
| Disrupted day | A 45-minute interruption appears after planning | Whether they expect review/approve/undo, what they postpone |
| Missing information | One task has no duration and one appointment has no firm time | Whether uncertainty is understandable rather than invented |
| Direction | Read an optional guiding principle, dismiss it, adjust its tone | Whether users find it helpful, annoying, or intrusive |

Ask the participant to think aloud; do not coach during observation. After each task: "What did you expect to happen?" and "What, if anything, surprised you?"

## Capture template (one row per distinct observation)

`study_id | participant_segment | date | context | observed_behavior | direct_quote_optional | task_success | time_to_start_s | steps_to_start | confusing_control | frequency_in_sample | idea_to_test | privacy_consent | source_link_or_notes`

Never store participant emails, identifiable X handles, raw calendar dumps, or real tasks in GitHub. Keep any consent records and interview notes in restricted local storage. Aggregate findings before writing repository documents.

## Pilot protocol (7 days; separate from the interview)

Recruit consenting testers only after the baseline planner is safe. Let them use normal planning features free of AI calls. Record only approved minimal telemetry (e.g. plan proposed / accepted / edited / rejected; seconds to first task start, session counts). Provide opt out.

**Targets are hypotheses, not findings or industry benchmarks:** 70% onboarding completion; >=50% of activated users return to plan on at least three days during week one; >=60% of proposals accepted with minor/no edits. From the founder's `dayframe.md`. Track rejected proposals and reasons even if adoption looks good.

**Qualitative gates:** Users can explain why an activity was prioritized, can correct the planner, can distinguish tasks from fixed appointments, and can recover from a disruption without deleting or duplicating tasks.

## How to use X research responsibly

Record `platform, post_url, post_date, screenshot_date, user-vs-brand, first_hand_or_second_hand, feature, direct_claim, likes/views_if_visible, evidence_quality, current_product_check, implication, status`. We have founder-supplied posts and screenshots; this is not a representative random sample. Only record links that were actually supplied or verified. Old complaints are not necessarily current. Distinguish Todoist problems from a third-party Raycast extension problem.

**Verified supplied examples for future review:** `https://x.com/lucianisgrey/status/1751842261439295793` (a dated Akiflow mobile/price switch account), `https://x.com/heyramzi/status/1764636149048295868` (positive Akiflow calendar/task integration), `https://x.com/robbettis/status/1484905312381734923` (historical criticism of Motion/Akiflow), `https://x.com/andrewjscott/status/1237003450640146433` (older Todoist praise with overview wish). These are source leads, not current feature facts.

## Analysis and decision log

Create a short findings summary after 10–15 interviews:
- Problem observed and the actual behavior behind it.
- Number of participants experiencing it (explicit small sample, not population %).
- Workarounds and competing products used.
- Proposed product solution and *smaller* alternative.
- Whether it belongs in P0 trust, Daily Compass MVP, Rescue My Day, Goal Pathways, or backlog.
- One success/failure test for each product change.

**Stop/go:** If the prototype increases planning time or users cannot explain why tasks moved, revise before building more automation. If they prefer simple lists and dismiss Daily Direction, keep those features optional rather than forcing them.
