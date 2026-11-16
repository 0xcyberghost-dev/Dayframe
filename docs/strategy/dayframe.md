# Dayframe --- Your Daily Command Center

## Product Strategy, UX, Architecture, Monetization & Roadmap

> **Positioning:** Make today count.\
> **Core idea:** A personal progress and productivity system that
> connects what people want to achieve with what they realistically do
> each day.

------------------------------------------------------------------------

# 1. Product vision

Dayframe is a universal to-do, daily planning and personal productivity
app. It should help people make meaningful progress across the different
parts of their lives---not just collect tasks in a list.

The product should help users:

-   Remember what they want to accomplish.
-   Turn longer-term goals into realistic daily actions.
-   Understand what deserves attention today.
-   Execute planned work without friction.
-   Adapt when plans change.
-   See meaningful progress over time.

Dayframe must remain universal. It should not assume that a user is a
student, cybersecurity professional, entrepreneur, or any other specific
identity. Users should define their own goals, life areas and preferred
ways of working.

The long-term ambition is to build a product people genuinely rely on
and are willing to pay for---not simply an app with a large feature
list.

## The central product loop

**Plan → Execute → Progress**

1.  **Plan:** Understand the user's goals, commitments, available time
    and priorities.
2.  **Execute:** Help the user start and complete meaningful work, using
    existing tools such as Focus Studio.
3.  **Progress:** Show how daily actions contribute to larger outcomes
    and help the user adjust their approach.

The product should feel like one connected system rather than a
collection of separate tools.

------------------------------------------------------------------------

# 2. The strategic thesis: what makes Dayframe different?

Dayframe should not be positioned as "ChatGPT inside a to-do app" or as
another generic AI planner.

Its strongest differentiation hypothesis is the continuity between:

-   Long-term goals.
-   Realistic daily actions.
-   Actual execution.
-   Recovery when plans are disrupted.
-   Measurable progress over time.

A user should be able to define something they want to achieve, turn it
into manageable milestones and tasks, work on those tasks, recover when
the day goes off-plan, and see whether they are making progress.

Suggested positioning:

> **Dayframe --- Make today count.**

Supporting product promise:

> Turn your goals into realistic daily action, stay focused, and keep
> making progress---even when plans change.

This is a hypothesis to validate with users, not a proven competitive
moat.

## The three signature concepts

### 2.1 Daily Compass

A personalized daily briefing that helps the user understand the day and
decide what matters most.

It uses information the user has provided or explicitly connected, such
as:

-   Goals and active priorities.
-   Tasks and due dates.
-   Calendar commitments.
-   Weekly timetable or recurring commitments.
-   Available time.
-   User preferences and planning rules.
-   Recent progress, where relevant.

Daily Compass should not merely summarize a task list. It should help
the user make a realistic plan.

### 2.2 Goal Pathways

A way to turn broad personal goals into manageable, editable steps.

Examples could include:

-   Learning a language.
-   Preparing for an examination.
-   Building a professional skill.
-   Completing a personal project.
-   Establishing a routine.
-   Working toward a fitness or creative goal.

The user supplies the goal. Dayframe can propose milestones, actions and
useful resources, but the user remains in control.

### 2.3 Rescue My Day

A recovery feature for when the user's original plan is no longer
realistic.

If a meeting runs late, an unexpected responsibility appears, energy is
low, or several tasks remain unfinished, Rescue My Day can suggest a
revised plan.

Its purpose is not to make the user feel guilty. It should help the user
preserve important commitments and make a better plan from the current
situation.

A possible product message:

> "You haven't failed your plan. Let's make a better one."

------------------------------------------------------------------------

# 3. Competitive landscape and differentiation

The market already contains strong planning and scheduling products.
Dayframe should not assume that adding AI to familiar features makes the
product unique.

## 3.1 Existing competitors

### Sunsama

Sunsama already offers guided daily planning, workload review,
timeboxing, shutdown rituals and connected-tool workflows. Its product
direction also includes agentic daily-planning capabilities that use
priorities, rules, connected tools and schedule context.

Sources: - https://www.sunsama.com/ - https://help.sunsama.com/

Research references: `turn126397search0`, `turn126397search1`,
`turn126397search2`, `turn126397search10`, `turn126397search11`,
`turn126397search12`.

### Reclaim

Reclaim already offers AI-assisted task scheduling, automatic
rescheduling, deadline-aware planning, priorities, split work sessions,
integrations, analytics and recommendations.

Sources: - https://reclaim.ai/

Research references: `turn126397search6`, `turn126397search7`,
`turn126397search9`, `turn126397search17`.

### Akiflow

Akiflow already combines daily planning, task time-blocking, a Today
view and calendar-based scheduling.

Sources: - https://akiflow.com/

Research references: `turn126397search3`, `turn126397search4`,
`turn126397search5`, `turn126397search13`.

## 3.2 What this means for Dayframe

The following ideas are not unique by themselves:

-   An AI-generated daily briefing.
-   AI task scheduling.
-   Automatic rescheduling.
-   Turning goals into generic plans.
-   A daily task dashboard.

Competitors already cover important parts of these experiences.

Dayframe should test a more integrated and approachable
personal-progress experience: connect user-defined goals to everyday
action, support execution, and help users recover from disruption.

Potential positioning opportunity:

-   Some competitors emphasize professional workflows, connected
    productivity tools or calendar optimization.
-   Dayframe can test a broader personal-life approach in which users
    define their own areas and goals.
-   The product can make the connection between long-term progress and
    today's realistic actions especially clear.

This is a positioning hypothesis. Interviews, prototypes and retention
data must determine whether users actually value it.

------------------------------------------------------------------------

# 4. Which feature should be built first?

## Recommendation: build Daily Compass first

Daily Compass should be the first major product experience, built as a
constrained daily-planning layer on top of the existing Dayframe
prototype.

It should use existing capabilities rather than replace them.

### Why Daily Compass first?

1.  **Frequent need:** Most users make decisions about what to do today.
    A daily planning experience can become a recurring habit.
2.  **Unifies existing features:** It can connect tasks, calendar,
    timetable, My Areas and Focus Studio.
3.  **Validates repeat use:** It can reveal whether users return to
    Dayframe to plan and execute.
4.  **Creates a foundation:** Rescue My Day and Goal Pathways can build
    on the same underlying task, goal and scheduling model.
5.  **Avoids premature AI spending:** A deterministic planner can
    deliver value before expensive AI features are introduced.

Do not begin by building a large AI system. First establish that the
planning experience is useful, reliable and understandable.

## Build on the existing prototype

The existing prototype has been described as containing:

-   Task management.
-   Calendar.
-   Weekly timetable.
-   My Areas.
-   Focus Studio.
-   Learning resources.

These features should be inspected in the actual source code before
deciding what to preserve, improve, extend or rebuild. Their
implementation and current behavior have not yet been independently
audited.

**Important:** Preserve the existing prototype and Focus Studio. Do not
replace working features unnecessarily. Do not assume integrations or
capabilities exist unless the code or connected service confirms them.

------------------------------------------------------------------------

# 5. Daily Compass: product experience and UX

Daily Compass should be a readable, editable daily briefing---not an AI
chat window.

The user should quickly understand:

-   What is happening today?
-   How much usable time do I have?
-   What matters most?
-   What is a realistic plan?
-   Why is Dayframe recommending these priorities?
-   What can I do if the plan changes?

## 5.1 Proposed information hierarchy

### 1. Greeting and date

A simple date-aware introduction and the heading:

**Your day at a glance**

Keep this area calm and useful. Avoid unnecessary decoration and
excessive dashboard cards.

### 2. Today's reality

Show the facts that shape the day:

-   Fixed commitments.
-   Available time.
-   Existing appointments.
-   Workload.
-   Important deadlines.
-   Relevant breaks or unavailable periods.

Do not imply that Dayframe knows about commitments unless they have been
entered by the user or imported through a genuinely connected
integration.

### 3. Your three priorities

Show a small number of meaningful priorities:

-   One primary outcome.
-   One or two secondary priorities.

The user should be able to edit or replace these. The goal is to create
clarity, not overwhelm the user with a long list.

### 4. Suggested plan

Show a realistic proposed schedule using:

-   Existing tasks.
-   Task durations, where known.
-   Fixed commitments.
-   Available time windows.
-   Breaks and reasonable free time.
-   Deadlines and priorities.

Do not automatically fill every free minute. A realistic plan needs
breathing room.

### 5. Plan controls

Offer clear actions:

-   Accept plan.
-   Edit plan.
-   Regenerate suggestions.
-   Mark something as not for today.

A generated plan should be a proposal until the user approves it.

### 6. Why these recommendations?

Briefly explain why an item was prioritized.

Examples:

-   "This is due tomorrow."
-   "You marked this as important."
-   "You have a free 45-minute window."
-   "You have already made progress on this goal."

Recommendations should be understandable rather than mysterious.

### 7. Start Focus Studio

Each suitable planned task should provide a direct way to begin a Focus
Studio session.

Focus Studio remains the execution experience. Daily Compass helps the
user decide what to work on; Focus Studio helps them work on it.

### 8. Evening reflection

At the end of the day, offer a lightweight review:

-   What did you complete?
-   What moved forward?
-   What did not happen?
-   What should be carried forward?
-   Was today's plan realistic?

Do not make the reflection feel like a performance review or punishment.

## 5.2 Desktop layout

A possible desktop structure:

-   **Sidebar:** existing navigation.
-   **Main content:** Today / Daily Compass.
-   **Optional context panel:** calendar commitments or relevant
    supporting information.

Potential navigation, subject to the existing prototype:

-   Today
-   Tasks
-   Calendar
-   Timetable
-   My Areas
-   Focus Studio
-   Learning
-   Settings

Do not introduce duplicate navigation if the current application already
has a coherent structure.

## 5.3 Mobile layout

Mobile should be designed deliberately rather than treated as a
compressed desktop screen.

Suggested structure:

-   Compact date and greeting.
-   Vertically stacked daily-planning sections.
-   Clear priority list.
-   Readable schedule.
-   Quick access to Focus Studio.
-   Simple bottom navigation if it fits the existing information
    architecture.
-   A sticky primary action such as "Start focus" or "Review plan",
    where useful.

Avoid wide tables, dense side-by-side panels and small touch targets.

## 5.4 Important day states

Daily Compass should account for different realities:

1.  **Normal day:** The user has a manageable number of commitments.
2.  **Busy day:** The user has limited available time and needs fewer
    priorities.
3.  **Disrupted day:** The original plan no longer fits.
4.  **Empty day:** The user has no tasks or commitments and needs a
    helpful starting point.
5.  **Low-energy day:** The user wants a lighter plan.
6.  **Incomplete information:** Some tasks have no duration or
    deadlines, so the planner should ask or make uncertainty visible
    rather than invent details.

------------------------------------------------------------------------

# 6. Personalization and onboarding

Personalization should make Dayframe more useful without turning
onboarding into a long questionnaire.

## 6.1 Information to learn progressively

Potential information includes:

-   User-defined goals.
-   User-defined life areas.
-   Active goals and current priorities.
-   Wake and sleep times, if the user wants to provide them.
-   Preferred working or learning windows.
-   Recurring commitments.
-   Typical task durations.
-   Energy patterns, if the user chooses to share them.
-   Preferred breaks.
-   Maximum daily workload.
-   Days or periods when the user is unavailable.
-   Planning style: structured or flexible, detailed or lightweight.

The app should not require every detail at signup.

## 6.2 Progressive onboarding

A sensible approach:

1.  Ask only a few essential questions at the beginning.
2.  Let users skip nonessential questions.
3.  Let them start using the app quickly.
4.  Ask for additional context when it becomes relevant.
5.  Use actual usage and explicit feedback to improve recommendations.
6.  Make inferred preferences visible and editable.

Do not silently turn guesses into permanent user preferences.

## 6.3 Daily personalization

The user should be able to tell Dayframe:

-   What matters most today.
-   What has changed.
-   How much time they have.
-   Whether their energy is high or low.
-   Whether they want a lighter or more ambitious plan.

The user should be able to correct the system easily.

------------------------------------------------------------------------

# 7. AI versus deterministic logic

AI should improve the experience, not become responsible for every
important calculation.

The most reliable approach is a hybrid system: deterministic application
logic handles facts and constraints; AI helps interpret, generate and
explain suggestions.

## 7.1 What should be deterministic?

Use normal application logic for:

-   Date and time arithmetic.
-   Time zones.
-   Recurrence rules.
-   Fixed events and unavailable periods.
-   Available-time calculations.
-   Task duration totals.
-   Workload limits.
-   Collision and overlap prevention.
-   Deadline enforcement.
-   Baseline priority scoring.
-   Candidate time-slot selection.
-   Task status and completion.
-   Progress aggregation.
-   Undo and change history.
-   Relationships between goals, milestones and tasks.

These rules must be testable and predictable.

## 7.2 What should AI do?

AI can help with:

-   Understanding goals written in natural language.
-   Turning broad goals into proposed milestones and actions.
-   Suggesting daily priorities.
-   Explaining why a task may deserve attention.
-   Summarizing the day or week.
-   Helping users describe changes to their plans.
-   Proposing alternatives through Rescue My Day.

AI should not be the source of truth for the user's schedule or task
records.

## 7.3 Safe AI workflow

A recommended workflow:

1.  The application gathers only the context needed for the request.
2.  AI returns a structured proposal that follows a defined schema.
3.  The application validates the proposal.
4.  Deterministic logic checks time constraints, deadlines and
    conflicts.
5.  The user sees a preview and explanation.
6.  The user approves or rejects the changes.
7.  Approved changes are applied through normal application logic.
8.  Important changes can be undone.

AI should never silently:

-   Mark tasks complete.
-   Delete tasks.
-   Change deadlines.
-   Move fixed calendar events.
-   Modify recurring commitments.
-   Make irreversible changes.

Always provide a non-AI fallback so core planning continues to work when
the AI service is unavailable.

------------------------------------------------------------------------

# 8. How existing Dayframe features should work together

Dayframe should have one coherent data model and one source of truth.
Features should share the same underlying records rather than maintain
separate copies of the same information.

## 8.1 Tasks

Tasks are the basic units of execution.

A task may be linked to:

-   A My Area.
-   A Goal.
-   A Milestone.
-   A due date.
-   An estimated duration.
-   A planned time block.
-   A Focus Studio session or history record.

Daily Compass should display and organize existing tasks, not create
duplicate copies for its own plan.

## 8.2 My Areas

My Areas represent the user's life domains or contexts.

Examples might include:

-   Personal.
-   Education.
-   Career.
-   Health.
-   Family.
-   Finance.
-   Creative projects.

These are examples, not mandatory categories. Users should define their
own areas.

Areas help users understand where their tasks and goals belong.

## 8.3 Goals and milestones

Goals represent desired outcomes.

Milestones represent meaningful stages toward a goal.

Tasks are the actions users complete to move through those milestones.

A simple relationship:

**Area → Goal → Milestone → Task**

Not every task needs to belong to a goal. Users should still be able to
create quick, standalone tasks.

## 8.4 Calendar

The calendar represents dated commitments and scheduled time.

It should distinguish between:

-   Fixed commitments.
-   User-created events.
-   Planned focus blocks.
-   Other scheduled activities.

Daily Compass uses the calendar to understand availability.

## 8.5 Weekly timetable

The weekly timetable should represent recurring availability or
commitments and reusable schedule templates.

It should feed the availability calculation rather than become a
competing source of calendar truth.

The exact relationship between timetable and calendar must be checked
against the current implementation before changing anything.

## 8.6 Focus Studio

Focus Studio is the execution environment.

A user should be able to start a focus session from a task in Daily
Compass. The resulting focus history should be linked to the relevant
task and, where appropriate, its goal or milestone.

Do not replace Focus Studio just to make the architecture look cleaner.
Preserve its working behavior and improve integration around it.

## 8.7 Learning resources

Learning resources should support goals, milestones and tasks rather
than become an isolated content library.

For example, a user could attach a resource to a milestone or a task
they are working on.

Avoid building a large resource marketplace before validating whether
users need one.

## 8.8 Daily Compass

Daily Compass is the planning and overview layer.

It should bring together the relevant existing information without
duplicating the underlying tasks, events or goals.

## 8.9 Rescue My Day

Rescue My Day should create proposals that reference existing task and
event IDs.

It should not create duplicate tasks or separate shadow schedules.

------------------------------------------------------------------------

# 9. Monetization strategy

A freemium model is a reasonable starting hypothesis.

The free product must be useful enough that people can build a real
habit with it. Paid features should offer meaningful additional value,
not hold basic productivity hostage.

## 9.1 Free plan

Potential free features:

-   Core task management.
-   Calendar.
-   Weekly timetable.
-   My Areas.
-   Focus Studio.
-   Basic deterministic Daily Compass.
-   Basic progress tracking.
-   Limited Goal Pathways or starter templates.

The free plan should not require AI to function.

## 9.2 Pro plan

Potential paid features:

-   AI-assisted Daily Compass recommendations.
-   AI-assisted Rescue My Day.
-   More advanced Goal Pathways.
-   More active goals and milestones.
-   Weekly and monthly reflections.
-   Richer progress insights.
-   Custom planning rules.
-   Additional templates and planning options.
-   Longer or more detailed history, where it creates real value.

Use fair-use limits or credits for AI features. Do not promise unlimited
AI usage before understanding the cost.

## 9.3 What should not be paywalled?

Avoid paywalling:

-   Basic task management.
-   Basic access to user data.
-   Task export.
-   Basic accessibility.
-   Account and data deletion.
-   Basic Focus Studio functionality.
-   Essential reliability and security.

## 9.4 Pricing

Do not lock pricing before validating willingness to pay.

Test a low-cost individual subscription hypothesis, potentially in the
low single-digit USD monthly range for global users, while considering
localized pricing and purchasing power.

The actual price should be informed by:

-   User interviews.
-   Competitor pricing.
-   Perceived value.
-   AI operating costs.
-   Payment processing fees.
-   Regional purchasing power.
-   Conversion and retention data.

If targeting Nigerian users as part of a global market, consider payment
methods and local payment support. Do not build team plans at the
beginning.

------------------------------------------------------------------------

# 10. Architecture and operating costs

## 10.1 Start with a modular monolith

Do not begin with microservices.

A modular monolith can keep the application easier and cheaper to build,
test, deploy and maintain.

Potential modules:

-   Authentication.
-   Tasks.
-   Calendar.
-   Goals and milestones.
-   Areas.
-   User preferences.
-   Planning engine.
-   Focus history.
-   AI services.
-   Subscription and usage metering.

The exact implementation must depend on the actual existing codebase.

## 10.2 Do not migrate the backend without evidence

The current Dayframe stack has not been established in this strategy
document.

Before choosing or changing infrastructure:

1.  Inspect the source code.
2.  Identify the current framework and architecture.
3.  Identify the database and authentication system.
4.  Understand how tasks, events and other records are stored.
5.  Review security rules and data access.
6.  Check hosting and operating costs.
7.  Identify the actual limitations.
8.  Decide whether the current stack can support the roadmap.

If the existing backend is stable, affordable and suitable, extend it.

PostgreSQL can be attractive for relational data and constraints.
Firebase can remain a valid option if the existing data model, security
rules and application requirements are suitable. Neither should be
selected or rejected without an audit.

## 10.3 Suggested architecture principles

-   Keep one source of truth for core records.
-   Use a clear application or API layer.
-   Keep planning logic separate from UI components.
-   Keep AI behind a server-side service or secure proxy.
-   Never expose secret API keys in client code.
-   Validate AI output against a strict schema.
-   Make the AI provider replaceable.
-   Track AI usage and costs.
-   Use quotas and rate limits.
-   Minimize the amount of user context sent to AI.
-   Log important actions without collecting unnecessary personal
    information.
-   Back up data and test restoration.

## 10.4 Cost-conscious AI

AI costs can grow quickly if every screen or task triggers a model call.

Control costs by:

-   Starting with a smaller, cost-effective model where quality is
    sufficient.
-   Keeping prompts concise.
-   Sending only relevant context.
-   Avoiding background AI calls at first.
-   Making AI user-triggered or tied to clear product actions.
-   Caching results when appropriate.
-   Applying usage quotas.
-   Monitoring cost per active user.
-   Keeping a deterministic fallback.

Do not build multiple AI-provider integrations before there is a real
need.

## 10.5 Infrastructure options researched

Supabase's published pricing has included a free tier with 500 MB
database capacity, 50,000 monthly active users and 1 GB storage; its Pro
plan has been listed from \$25/month, and free projects may pause after
a period of inactivity. Confirm current terms before making a decision.

Reference: `turn385291search0`\
Official site: https://supabase.com/pricing

Firebase publishes a no-cost Spark plan and usage-based pricing for
services such as Firestore. Confirm the current quotas and limits for
the services Dayframe actually uses.

References: `turn385291search6`, `turn385291search8`\
Official site: https://firebase.google.com/pricing

AI API prices are token- and model-dependent and can change. Check the
current official pricing before choosing a provider or setting a
subscription price.

References: `turn385291search2`, `turn385291search7`\
Official site: https://openai.com/api/pricing/

These figures are research context, not a recommendation to migrate or a
guarantee of current pricing.

------------------------------------------------------------------------

# 11. Security, privacy and accessibility

Dayframe may contain personal goals, schedules, habits, reflections and
other information users consider private. Treat this data carefully.

## 11.1 Security foundations

Plan for:

-   Secure authentication and session handling.
-   User-level access controls.
-   TLS for data in transit.
-   Server-side secret management.
-   Input and output validation.
-   Protection against unauthorized record access.
-   Backups and tested restoration.
-   Account deletion.
-   Appropriate audit history for important changes.
-   Rate limiting where needed.
-   Safe handling of payment and subscription state.

Do not rely on the client alone to enforce access permissions.

## 11.2 AI privacy

Users should understand when AI is involved and what information is
sent.

Provide:

-   Clear AI-use disclosure.
-   Optional AI features where practical.
-   Data minimization.
-   User control over goals and preferences.
-   Visibility into inferred preferences.
-   Ability to correct or delete personal context.
-   Clear data-retention and deletion policies.
-   No unrelated use of personal data.

## 11.3 AI safety and control

Relevant LLM risks include:

-   Prompt injection.
-   Sensitive information disclosure.
-   Insecure output handling.
-   Excessive agency.
-   Overreliance on AI output.

References: `turn385291search10`, `turn385291search9`\
OWASP:
https://owasp.org/www-project-top-10-for-large-language-model-applications/

The application must validate AI suggestions and retain control over
actions.

## 11.4 Accessibility

Use WCAG 2.2 AA as a baseline target.

Consider:

-   Keyboard navigation.
-   Screen-reader semantics.
-   Sufficient color contrast.
-   Never communicating status by color alone.
-   Visible focus indicators.
-   Adjustable text.
-   Reduced-motion preferences.
-   Accessible charts and progress indicators.
-   Alternatives to drag-and-drop.
-   Comfortable touch targets.

Reference: `turn385291search1`\
W3C: https://www.w3.org/TR/WCAG22/

## 11.5 Privacy and legal considerations

Depending on the users and markets served, Dayframe may need to consider
laws such as the Nigeria Data Protection Act 2023 and GDPR.

Obtain appropriate legal review for privacy notices, terms, consent,
retention, deletion and international data handling. This strategy is
not legal advice.

------------------------------------------------------------------------

# 12. Roadmap and build sequence

The following is a proposed sequence. Time estimates are planning
estimates, not commitments. Actual timing depends on the quality and
structure of the existing prototype.

## Stage 0 --- Validate the problem (1--2 weeks)

Before major development:

-   Interview 10--15 potential users.
-   Understand how they currently plan their days.
-   Identify where their existing tools fail.
-   Ask how they recover when plans change.
-   Learn whether they connect daily tasks to longer-term goals.
-   Test a clickable Daily Compass prototype.
-   Observe whether users understand and want the experience.

Do not ask only whether people "like" the idea. Look for evidence of
real problems and existing workarounds.

## Stage 1 --- Planning foundation (1--2 weeks)

-   Audit the existing application.
-   Understand the current task, calendar and timetable models.
-   Define user planning preferences.
-   Define availability rules.
-   Establish workload limits.
-   Implement transparent baseline priority scoring.
-   Build and test deterministic planning logic.

## Stage 2 --- Daily Compass MVP (2--3 weeks)

-   Build the daily briefing.
-   Show commitments and available time.
-   Select or suggest priorities.
-   Generate a realistic schedule proposal.
-   Explain recommendations.
-   Allow edit, accept and reject.
-   Link planned tasks to existing task records.
-   Connect task actions to Focus Studio.
-   Support mobile and desktop.
-   Ensure it works without AI.

## Stage 3 --- Rescue My Day (1--2 weeks)

-   Identify unfinished and affected tasks.
-   Preserve fixed commitments.
-   Consider deadlines and priorities.
-   Propose a revised schedule.
-   Preview changes before applying.
-   Allow rejection and undo.
-   Avoid duplicate tasks and silent changes.

## Stage 4 --- Goal Pathways (2--3 weeks)

-   Allow users to define goals in their own words.
-   Create editable milestones.
-   Use quotas and rate limits.
-   Minimize the amount of user context sent to AI.
-   Log important actions without collecting unnecessary personal
    information.
-   Back up data and test restoration.

## 10.4 Cost-conscious AI

AI costs can grow quickly if every screen or task triggers a model call.

Control costs by:

-   Starting with a smaller, cost-effective model where quality is
    sufficient.
-   Keeping prompts concise.
-   Sending only relevant context.
-   Avoiding background AI calls at first.
-   Making AI user-triggered or tied to clear product actions.
-   Caching results when appropriate.
-   Applying usage quotas.
-   Monitoring cost per active user.
-   Keeping a deterministic fallback.

Do not build multiple AI-provider integrations before there is a real
need.

## 10.5 Infrastructure options researched

Supabase's published pricing has included a free tier with 500 MB
database capacity, 50,000 monthly active users and 1 GB storage; its Pro
plan has been listed from \$25/month, and free projects may pause after
a period of inactivity. Confirm current terms before making a decision.

Reference: `turn385291search0`\
Official site: https://supabase.com/pricing

Firebase publishes a no-cost Spark plan and usage-based pricing for
services such as Firestore. Confirm the current quotas and limits for
the services Dayframe actually uses.

References: `turn385291search6`, `turn385291search8`\
Official site: https://firebase.google.com/pricing

AI API prices are token- and model-dependent and can change. Check the
current official pricing before choosing a provider or setting a
subscription price.

References: `turn385291search2`, `turn385291search7`\
Official site: https://openai.com/api/pricing/

These figures are research context, not a recommendation to migrate or a
guarantee of current pricing.

------------------------------------------------------------------------

# 11. Security, privacy and accessibility

Dayframe may contain personal goals, schedules, habits, reflections and
other information users consider private. Treat this data carefully.

## 11.1 Security foundations

Plan for:

-   Secure authentication and session handling.
-   User-level access controls.
-   TLS for data in transit.
-   Server-side secret management.
-   Input and output validation.
-   Protection against unauthorized record access.
-   Backups and tested restoration.
-   Account deletion.
-   Appropriate audit history for important changes.
-   Rate limiting where needed.
-   Safe handling of payment and subscription state.

Do not rely on the client alone to enforce access permissions.

## 11.2 AI privacy

Users should understand when AI is involved and what information is
sent.

Provide:

-   Clear AI-use disclosure.
-   Optional AI features where practical.
-   Data minimization.
-   User control over goals and preferences.
-   Visibility into inferred preferences.
-   Ability to correct or delete personal context.
-   Clear data-retention and deletion policies.
-   No unrelated use of personal data.

## 11.3 AI safety and control

Relevant LLM risks include:

-   Prompt injection.
-   Sensitive information disclosure.
-   Insecure output handling.
-   Excessive agency.
-   Overreliance on AI output.

References: `turn385291search10`, `turn385291search9`\
OWASP:
https://owasp.org/www-project-top-10-for-large-language-model-applications/

The application must validate AI suggestions and retain control over
actions.

## 11.4 Accessibility

Use WCAG 2.2 AA as a baseline target.

Consider:

-   Keyboard navigation.
-   Screen-reader semantics.
-   Sufficient color contrast.
-   Never communicating status by color alone.
-   Visible focus indicators.
-   Adjustable text.
-   Reduced-motion preferences.
-   Accessible charts and progress indicators.
-   Alternatives to drag-and-drop.
-   Comfortable touch targets.

Reference: `turn385291search1`\
W3C: https://www.w3.org/TR/WCAG22/

## 11.5 Privacy and legal considerations

Depending on the users and markets served, Dayframe may need to consider
laws such as the Nigeria Data Protection Act 2023 and GDPR.

Obtain appropriate legal review for privacy notices, terms, consent,
retention, deletion and international data handling. This strategy is
not legal advice.

------------------------------------------------------------------------

# 12. Roadmap and build sequence

The following is a proposed sequence. Time estimates are planning
estimates, not commitments. Actual timing depends on the quality and
structure of the existing prototype.

## Stage 0 --- Validate the problem (1--2 weeks)

Before major development:

-   Interview 10--15 potential users.
-   Understand how they currently plan their days.
-   Identify where their existing tools fail.
-   Ask how they recover when plans change.
-   Learn whether they connect daily tasks to longer-term goals.
-   Test a clickable Daily Compass prototype.
-   Observe whether users understand and want the experience.

Do not ask only whether people "like" the idea. Look for evidence of
real problems and existing workarounds.

## Stage 1 --- Planning foundation (1--2 weeks)

-   Audit the existing application.
-   Understand the current task, calendar and timetable models.
-   Define user planning preferences.
-   Define availability rules.
-   Establish workload limits.
-   Implement transparent baseline priority scoring.
-   Build and test deterministic planning logic.

## Stage 2 --- Daily Compass MVP (2--3 weeks)

-   Build the daily briefing.
-   Show commitments and available time.
-   Select or suggest priorities.
-   Generate a realistic schedule proposal.
-   Explain recommendations.
-   Allow edit, accept and reject.
-   Link planned tasks to existing task records.
-   Connect task actions to Focus Studio.
-   Support mobile and desktop.
-   Ensure it works without AI.

## Stage 3 --- Rescue My Day (1--2 weeks)

-   Identify unfinished and affected tasks.
-   Preserve fixed commitments.
-   Consider deadlines and priorities.
-   Propose a revised schedule.
-   Preview changes before applying.
-   Allow rejection and undo.
-   Avoid duplicate tasks and silent changes.

## Stage 4 --- Goal Pathways (2--3 weeks)

-   Allow users to define goals in their own words.
-   Create editable milestones.
-   Suggest manageable actions.
-   Turn approved actions into normal Dayframe tasks.
-   Attach relevant learning resources.
-   Calculate progress from real completed work.
-   Preserve existing unrelated tasks.

## Stage 5 --- Monetization and optimization

Only after the product demonstrates repeated value:

-   Test Pro features.
-   Introduce server-side subscription checks.
-   Add AI usage metering and quotas.
-   Test pricing and willingness to pay.
-   Improve retention based on user behavior.
-   Refine onboarding and recommendations.

------------------------------------------------------------------------

# 13. Acceptance criteria

These criteria should guide implementation and testing.

## 13.1 Planning foundation

-   User preferences can be created, edited and deleted.
-   Fixed events are treated as unavailable.
-   Available time is calculated correctly.
-   Tasks with missing durations are flagged or handled transparently.
-   Suggested tasks do not overlap.
-   Existing task records are preserved.
-   Existing Focus Studio behavior remains functional.
-   Time-zone and daylight-saving behavior is tested where relevant.

## 13.2 Daily Compass

-   Works on desktop and mobile.
-   Shows relevant commitments.
-   Calculates available time accurately.
-   Suggests a manageable number of priorities.
-   Respects user preferences and workload limits.
-   Explains recommendations.
-   Allows the user to edit, reject or approve the plan.
-   References existing tasks instead of duplicating them.
-   Refreshing the page does not create duplicate plans.
-   Works when AI is unavailable.
-   Provides helpful empty, busy and disrupted states.

## 13.3 Rescue My Day

-   Excludes completed tasks from recovery suggestions.
-   Preserves fixed commitments.
-   Considers deadlines and task priorities.
-   Shows proposed changes before applying them.
-   Allows rejection and undo.
-   Does not silently mark tasks complete.
-   Does not duplicate tasks.
-   Does not silently alter recurring commitments.

## 13.4 Goal Pathways

-   Users can create goals in free-form language.
-   Milestones are editable.
-   Suggested actions can be reviewed before becoming tasks.
-   Approved actions become ordinary Dayframe tasks.
-   Progress is based on actual activity and completion.
-   Existing unrelated tasks are not deleted or changed.

## 13.5 Monetization

-   Subscription checks are enforced server-side.
-   AI usage is metered.
-   Limits are clear to users.
-   Payment failures are handled gracefully.
-   Cancellation does not remove access to the user's own data.
-   Core free functionality continues to work.

------------------------------------------------------------------------

# 14. Pilot metrics and validation

The following are proposed pilot targets, not industry benchmarks or
guaranteed outcomes.

  -----------------------------------------------------------------------
  Metric                                               Initial hypothesis
  ------------------------------ ----------------------------------------
  Pilot onboarding completion                                At least 70%

  Activated users who return to                              At least 50%
  plan on 3+ days in week one    

  Plans accepted with minor or                               At least 60%
  no edits                       

  Users can explain why                            Qualitative validation
  priorities were selected       

  Users would be disappointed if             Meaningful positive response
  Daily Compass disappeared      
  -----------------------------------------------------------------------

Measure:

-   Activation.
-   Onboarding completion.
-   Daily plan creation.
-   Plan acceptance.
-   Number and type of plan edits.
-   Task completion.
-   Focus Studio usage.
-   Rescue My Day usage.
-   Weekly active users.
-   Week 4 retention.
-   Week 12 retention.
-   Free-to-paid conversion.
-   AI cost per active user.
-   User-reported usefulness and trust.

Do not optimize for a high number of AI interactions. Optimize for users
making progress and returning because the product helps them.

------------------------------------------------------------------------

# 15. Features to avoid for now

Do not expand the product in every direction at once.

Defer:

-   Autonomous AI agents.
-   Voice control.
-   A social productivity network.
-   Team collaboration.
-   A massive learning-resource marketplace.
-   Predictive analytics.
-   Multiple AI-provider integrations.
-   Wearable integrations.
-   Competitive leaderboards.
-   Complex project-management functionality.

Also avoid:

-   Making AI chat the main interface.
-   Forcing users to generate an AI plan every morning.
-   Making every task dependent on AI.
-   Punishing users for resting or missing a streak.
-   Filling every free calendar slot.
-   Rebuilding functional features just for architectural tidiness.
-   Adding integrations before users demonstrate demand.

The goal is a coherent product, not the longest feature list.

------------------------------------------------------------------------

# 16. What will make people keep using Dayframe after six months?

A useful first-day experience is not enough. Long-term retention comes
from repeated value and continuity.

## 16.1 Show progress toward outcomes

Do not show only how many tasks were completed.

Help users see meaningful movement:

-   Focus hours.
-   Learning sessions.
-   Project milestones.
-   Goal progress.
-   Consistency over time.
-   Areas receiving attention.
-   Goals that may have been neglected.

Avoid turning every aspect of life into a score.

## 16.2 Remember user-controlled context

Users should not have to re-explain their goals, preferences and
planning rules every day.

Context should be:

-   Useful.
-   Visible.
-   Editable.
-   User-controlled.
-   Respectful of privacy.

## 16.3 Make recovery genuinely helpful

Plans fail. The product should still be useful when they do.

Rescue My Day can become a recurring reason to trust Dayframe if it
helps users adapt without guilt or confusion.

The emotional experience matters: help users restart rather than making
them feel that they have failed.

## 16.4 Make execution frictionless

Focus Studio should make it easy to move from deciding what matters to
actually doing it.

A user should not need to navigate through several unrelated screens to
start working on a planned task.

## 16.5 Build a useful weekly reflection

A weekly review can help users understand:

-   What progressed?
-   Which goals received attention?
-   What was repeatedly postponed?
-   Were plans realistic?
-   What should change next week?
-   What deserves priority now?

The review should produce useful decisions, not just statistics.

------------------------------------------------------------------------

# 17. The most important product decisions

1.  **Daily Compass comes first.** Build it as a planning layer over the
    existing prototype.
2.  **Do not start with expensive AI.** Build deterministic planning and
    validate the experience first.
3.  **Preserve existing functionality.** Especially inspect and preserve
    Focus Studio and other working features.
4.  **Use one source of truth.** Tasks, goals, milestones, calendar and
    planning must work together.
5.  **Keep the product universal.** Users define their own goals and
    areas.
6.  **Keep users in control.** AI proposes; the application validates;
    users approve.
7.  **Make the free product useful.** Monetize advanced value, not basic
    productivity.
8.  **Validate retention before scaling.** A feature is not successful
    just because it is impressive in a demo.
9.  **Keep infrastructure affordable.** Extend the current stack if it
    is suitable; do not migrate without evidence.
10. **Build for trust.** Privacy, reliability, accessibility and
    transparent recommendations are product features.

------------------------------------------------------------------------

# 18. Immediate next steps

Before writing major new features:

## Step 1 --- Audit the existing prototype

Inspect:

-   Current framework and project structure.
-   Task model and task lifecycle.
-   Calendar implementation.
-   Weekly timetable implementation.
-   My Areas.
-   Focus Studio and its stored session history.
-   Learning resources.
-   Authentication and user data boundaries.
-   Database structure and security rules.
-   Existing mobile and desktop layouts.
-   Existing integrations, if any.
-   Current hosting and operating costs.

Do not assume a feature works based only on its name or a screenshot.

## Step 2 --- Classify every existing feature

For each feature, decide whether to:

-   Preserve.
-   Improve.
-   Extend.
-   Rebuild only if genuinely necessary.
-   Defer.

Record the reason for each decision.

## Step 3 --- Define the shared data model

Agree on how tasks, areas, goals, milestones, calendar events, timetable
rules, focus sessions and planning proposals relate to one another.

Do this before building features that would otherwise create duplicate
data.

## Step 4 --- Produce the Daily Compass UX specification

Include:

-   Desktop layout.
-   Mobile layout.
-   First-use onboarding.
-   Normal day.
-   Busy day.
-   Disrupted day.
-   Empty day.
-   Missing or uncertain task information.
-   Edit, approve and reject interactions.
-   Accessibility considerations.

## Step 5 --- Build the deterministic planner

Test time calculations, availability, fixed commitments, task durations,
workload limits, deadlines and collision prevention.

## Step 6 --- Add AI only after the foundation works

Use AI for natural-language understanding, suggestions and explanations.
Validate every output and require approval before meaningful changes.

## Step 7 --- Test with real users

Observe actual usage. Measure whether users return, whether they trust
the plan and whether Dayframe helps them make progress.

------------------------------------------------------------------------

# 19. Final recommendation

The strongest next move is not to add more features. It is to make the
existing Dayframe experience feel like one connected system.

Build **Daily Compass** first as a constrained, dependable
daily-planning layer on top of the current prototype.

Then:

1.  Audit the existing source code before proposing implementation
    changes.
2.  Define the shared data model.
3.  Design the Daily Compass experience for desktop and mobile.
4.  Build the deterministic planning engine.
5.  Add AI recommendations and explanations only after the foundation
    works.
6.  Validate the experience with real users.
7.  Build Rescue My Day and Goal Pathways from the same foundation.
8.  Test monetization after users demonstrate repeated value.

The central question is not:

> "How many AI features can Dayframe offer?"

It is:

> **"Can Dayframe help someone make meaningful progress today, recover
> when life changes their plans, and see that progress accumulating over
> months?"**

If Dayframe can consistently do that better for its chosen users than
their current combination of notes, calendars, task apps and AI tools,
it has a reason to exist.

------------------------------------------------------------------------

## Research references and useful official resources

The following references were used in the earlier strategy research.
Product features, pricing and policies change, so verify them before
making implementation or purchasing decisions.

### Competitor research

-   Sunsama: https://www.sunsama.com/
-   Sunsama help center: https://help.sunsama.com/
-   Reclaim: https://reclaim.ai/
-   Akiflow: https://akiflow.com/

Research reference IDs: - Sunsama: `turn126397search0`,
`turn126397search1`, `turn126397search2`, `turn126397search10`,
`turn126397search11`, `turn126397search12` - Reclaim:
`turn126397search6`, `turn126397search7`, `turn126397search9`,
`turn126397search17` - Akiflow: `turn126397search3`,
`turn126397search4`, `turn126397search5`, `turn126397search13`

### Infrastructure and AI pricing

-   Supabase pricing: https://supabase.com/pricing
-   Firebase pricing: https://firebase.google.com/pricing
-   OpenAI API pricing: https://openai.com/api/pricing/

Research reference IDs: - Supabase: `turn385291search0` - Firebase:
`turn385291search6`, `turn385291search8` - AI pricing:
`turn385291search2`, `turn385291search7`

### Security and accessibility

-   OWASP Top 10 for LLM Applications:
    https://owasp.org/www-project-top-10-for-large-language-model-applications/
-   WCAG 2.2: https://www.w3.org/TR/WCAG22/

Research reference IDs: - OWASP: `turn385291search10`,
`turn385291search9` - WCAG 2.2: `turn385291search1`

------------------------------------------------------------------------

**Document purpose:** This file is the strategic handoff for Dayframe.
It captures the product vision, differentiation hypothesis, feature
strategy, UX direction, architecture principles, monetization, security,
roadmap, validation metrics and immediate next steps. It is not a
source-code audit or a claim that the proposed features have already
been implemented.