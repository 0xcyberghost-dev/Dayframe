# Daily Compass — Stage 0 interaction prototype

**Status:** Research-only prototype, not Dayframe V2 production and not deployed.

This HTML file is a **standalone, offline interactive study aid** based on `docs/product/DAILY_COMPASS_MVP_SPEC.md`. It does **not** import or modify any existing Dayframe browser storage, settings, accounts, calendars or focus sessions. There is no external network request, analytics, AI API call, or persistent user data. All sample tasks are fictional.

## How to test

1. Download `index.html` from this directory and open it in a modern desktop or mobile browser.
2. Try **Normal day**, **Busy day**, and **Disrupted day**.
3. Select up to three priorities and click **Preview my plan**.
4. Test **Accept plan**, **Undo acceptance**, and **Add a 45-minute interruption**.
5. Try hiding the optional **Daily Direction**.
6. Optionally enable **Measure this test session** under **Planning effort**; preview, approve and select **Start Focus Studio** to see locally calculated time and actions. Turn it off to erase the result. This is the demo handoff, not a real focus session.
7. Give participants the neutral tasks from `docs/research/STAGE0_VALIDATION_KIT.md`; observe before explaining.

**Reminder:** "Start Focus Studio" is intentionally a **demonstration placeholder**, not a connection to the original application. Nothing written in this prototype survives refreshing the page.

## What has been tested

- Inline JavaScript passes `node --check`.
- Browser interaction was smoke-tested in Chromium at **1280px and 390px**: scenario rendering, plan preview, accept/undo, hiding guidance, and no horizontal overflow; optional Planning Effort opt-in, completion, opt-out, per-scenario reset and 390px layout.
- Tests were run with Playwright `page.set_content()`; direct file navigation was blocked by the test environment. No public or live Dayframe deployment was tested.

See `docs/product/PLANNING_EFFORT_EXPERIMENT.md` for the privacy and measurement contract. The metric is **off by default**, never stored or sent to a server, and is not used as a productivity grade.

## What is not validated

Real-user comprehension and retention; integration with current V1 storage, Focus Studio or recurring tasks; account synchronization; availability-calculation precision; security of any future server; all mobile browsers.

## Next gate

Test the prototype with 10–15 consenting participants; consolidate results before adding a persistent planning engine to existing V1 code. The existing GitHub release `V1.0.0` must remain unchanged.
