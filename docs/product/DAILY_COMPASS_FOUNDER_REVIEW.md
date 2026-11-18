# Dayframe V2 — Founder review: calendar accepted, Daily Compass next

**Date:** 17 November 2026  
**Status:** Internal acceptance of the calendar's readability direction, **not public release approval**.

## Feedback received

The founder explored the improved calendar and reports that the design **looks good, is easy to read, and is cleaner** than the preceding version. This supports keeping the current visual language and pausing elective calendar redesigns. It is one person's direct feedback; it does not replace external validation, accessibility testing, or mobile/device checks.

**Decision:** Keep the existing month grid, subtle event/one-time-task markers, readable selected-day agenda, and recurring rituals in My Day. No more cosmetic redesign now.

## Next focus: make the first exceptional Daily Compass experience reliable and simple

The current development branch already contains a separate day-specific plan store with Review → Save → Undo/Remove and a Focus Studio handoff. This workflow needs **founder usability review**, not a new parallel planning UI.

### Test with fictional data (no personal information)

Download a fresh ZIP of `develop/dayframe-v2` (not the older Calendar Clarity ZIP). From the extracted repository root run:

```powershell
python -m http.server 8767 --bind 127.0.0.1 --directory dist
```

Open `http://localhost:8767` in Chrome/Edge. The port 8767 storage origin is separate from earlier 8765/8766 tests.

1. **Simple day:** Create two fictional tasks on a future date, one scheduled and one flexible. My Day → select future date → Plan my day → choose up to three priorities → Preview. Confirm the fixed task keeps its original time.
2. **Save/return:** Save the proposed day plan. Refresh, reselect the saved future date, and open Plan my day. Confirm it is still present; check whether finding it feels effortless.
3. **Undo:** Save a revised plan, undo it, and confirm the earlier approved plan returns. Also try Remove saved plan; original task records must remain.
4. **Overload:** Create two fixed appointments and too much flexible work; preview the day. Is it clear which activity doesn't fit, and how to request a lighter plan?
5. **Execution handoff:** On today's date, test Focus on this. It should open the existing Focus Studio with the task selected but not start the timer automatically. **Do not expect this action to rewrite task times.**
6. **Daily Direction:** Check whether the optional guidance is helpful and compact, and whether hiding it is clear.

### Report only what was observed

`Device/browser | Action | Expected | Observed | Confusing? | Screenshot (fictional data only) | Improvement idea`

Focus questions:
- Can a new user understand **Plan my day → Preview → Save → Start Focus** without instructions?
- Is saved-plan approval too complex for someone who wants to begin quickly?
- Does the UI expose enough context without filling the screen with controls?
- Are appointments and recurring rituals handled safely?

## Quality gates

GitHub Actions browser checks and 28 Node tests have passed on `develop/dayframe-v2` (run `44029172725`). Still needed: founder testing on Windows/mobile, real participant interviews (10–15) and an accessibility/security/privacy review. The founder's 12-person research report contained simulated profiles, not verified interviews.

No merge to `main`, rewrite of `V1.0.0`, Firebase deployment, or live ChatGPT Site redeployment is authorized here. Continue to defer email integrations and timetable-file imports.


## Priority discoverability — founder feedback, 17 Nov 2026

**Observation:** The founder created tasks and liked the calendar schedule, but could not find the control for choosing priorities. The control was in **My Day → Plan my day → Choose up to three priorities**, hidden inside an initially collapsed Daily Compass card. **Calendar** did not contain this selector; the task editor's High / Medium / Low priority setting is a different concept from selecting the day's one-to-three priorities.

**Refinement implemented on V2 development branch:** My Day now visibly displays a compact **Choose your priorities** section beneath the Daily Compass heading even when the planner is collapsed. It previews up to three unfinished tasks for the selected date with checkboxes and a **0 of 3 selected** status. Opening **Plan my day** reveals the full list, schedule preview and Save controls. Selection is not persisted until a plan is approved. The change does not add a second dashboard or alter Calendar.

**Specific user test:** Can a new participant locate and select a priority on My Day without first being told to open a collapsed planning panel? Test on mobile as well as desktop and check screen height. Do not claim this is validated by one founder observation.
