# Dayframe — Planning Effort experiment (Stage 0)

**Status:** Implemented as an isolated **research-only prototype**, not in live Dayframe and not a user-validated metric. Tested in Chromium with fictional data.

## Design principle

**Powerful when needed. Simple by default.** Planning Effort should **not** become a public score, leaderboard, streak, or countdown that pressures people. It is primarily a research measure of unnecessary friction and an optional, private personal insight.

### What users see

The normal Daily Compass screen stays focused on:
1. A calm statement of today's fixed commitments and protected rest.
2. One to three editable priorities.
3. A reviewable schedule proposal.
4. A prominent **Start Focus Studio** handoff.
5. Short optional Daily Direction, which can be hidden.

The **Planning effort** panel is tucked below today's workload card, **off by default**. It offers **Measure this test session**, with the reassurance **No network requests, analytics, or storage**.

After enabling it, the user previews and approves a plan and presses **Start Focus Studio**. Only then does the panel display:

> **Planning effort**  
> **Time to demo Focus handoff:** `1m 24s` (illustrative, not a study result)  
> **Interactions:** `4` (illustrative)  
> **Did this feel easier than your current approach?** `Easier` · `About the same` · `Harder`

The prototype's Focus button does not actually start the existing Focus Studio; the measured endpoint is the **demo handoff**. A real product metric would end at successful focus-session start or first execution action.

### Measurement contract

- **Start:** user explicitly opts in. Start at `performance.now()`, not a wall-clock timestamp or hidden browser telemetry.
- **End:** the demo's Focus handoff. Count only successful planning actions (priority changes, preview, approval, undo, reset, interruption, or hiding optional direction); record other attempts separately if studying friction.
- **Duration:** elapsed monotonic time, minus intervals when the tab was hidden. This excludes background-tab time, not all forms of inactivity.
- **Repetitions:** switching test scenarios resets the timer and action count. Reloading clears everything. Opting out clears results immediately.
- **Privacy:** no storage, no data uploads, no analytics, no third-party models. Nothing is shared with the builder unless the user voluntarily reports it.
- **Qualitative result:** users can indicate easier/same/harder, with no automated interpretation of mood or wellbeing.
- **Target:** test whether a participant can reach the first task in around two minutes, but do **not** show an arbitrary "failed" badge if it takes longer. Compare against each participant's own method under similar tasks, and record why it differs.
- **Reporting:** only publish aggregates with genuine consent, a sample size and scenario description; `0m 00s` produced by automation is a test value, not a customer outcome.

## Usability hypotheses

- Users should identify their top task and reach a meaningful next action without lots of setup.
- Users should understand fixed appointments vs movable tasks and be able to override proposals.
- Users should not feel rushed or monitored because of the metric.
- The optional Daily Direction is valuable only if it adds clarity rather than reading time.
- A more powerful view should be available to people who need it without requiring it from everyone.

## Research acceptance criteria

A reviewer should be able to turn off measurement and verify the result disappears. Automated tests cover opt-in/no-consent, scenario reset, three interactions and result display, opting out, no persistence, and 390px layout. No network calls or user tasks are involved.

**Safety gate:** This must not be merged as a production analytics feature. First complete P0 real-origin storage checks, interview 10–15 real participants, and obtain explicit consent for any future product analytics. The founder's 12-profile report explicitly called its participants simulated; it is not evidence of real usage.
