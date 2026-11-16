# Dayframe — Make today count

**Plan → Execute → Progress** · **Powerful when needed. Simple by default.**

Dayframe is a universal personal productivity planner. This private repository preserves the original ChatGPT Sites V1 application and contains research/design work for V2.

## Source and release safety

- **Immutable V1 checkpoint:** GitHub release/tag `V1.0.0` on `main`. The existing live ChatGPT Site is **not** redeployed from this repository by the research work.
- **Recovered application:** `dist/index.html`, `dist/app.js`, `dist/styles.css`. These are the **Sites-saved static application assets**, not a separately recovered multi-file React source tree.
- **Private hosting metadata:** `.openai/hosting.json` remains local and is intentionally excluded from GitHub.
- **Local-only storage:** V1 stores planner data in browser `localStorage`. There is no real cloud sync or authenticated multiuser account storage in this code. Export backups before clearing browser data.
- **Development branch:** `develop/dayframe-v2` contains planning documents and a standalone Stage 0 interactive prototype. It does not modify the original V1 app or live deployment.

## Explore V1 locally

Open `dist/index.html` in a modern browser, or, if you have Python installed, serve the static directory locally:

```sh
python -m http.server 8000 --directory dist
```

Then visit `http://localhost:8000`. Keep local testing separate from the Sites deployment. Browser storage is origin-scoped; your local copy will not automatically contain tasks from the live site.

## Current V2 research work (not production features)

- [Original founder product strategy](docs/strategy/dayframe.md)
- [Research-informed product decisions](docs/strategy/PRODUCT_DECISIONS.md)
- [Existing customer/competitor research snapshot](docs/research/VOICE_OF_CUSTOMER_SNAPSHOT_2026-11-16.md)
- [Stage 0 interview and seven-day pilot kit](docs/research/STAGE0_VALIDATION_KIT.md)
- [Daily Compass MVP specification](docs/product/DAILY_COMPASS_MVP_SPEC.md)
- [V1 security review and unresolved risks](docs/security/V1_STATIC_SECURITY_REVIEW_2026-11-16.md)
- [Standalone clickable Daily Compass research prototype](research/prototypes/daily-compass/index.html)

## Build order

Preserve V1 → address P0 data-integrity risks → validate customer workflow → map V1 data model → implement no-AI Daily Compass → test and improve → Rescue My Day → Goal Pathways → test monetization.

**Development safeguards:** Keep V1's interface, Focus Studio, calendar, timetable and areas intact unless a demonstrated issue requires change. No silent AI edits, no secret keys in client code, no unapproved public deployment, no claim of customer validation without actual interviews.

## Important caveat

A strategic source document and prototype do not demonstrate production readiness. The user-testing results and engineering fixes are still pending.
