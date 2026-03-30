# 🇨🇦 Canada App

## Business Requirements Document (BRD)

### Version 1.2 --- Wizard Accessibility Update (Basic/Simple Wizard Mode)

------------------------------------------------------------------------

# 1. Executive Summary

Canada App is a self-serve web application that enables users to
estimate their likelihood of immigrating to Canada based on publicly
available program criteria.

The platform provides:

-   Express Entry CRS score estimation
-   Federal program eligibility signals (CEC, FSW, FST)
-   Province-by-province opportunity signals
-   Remote/rural filtering logic
-   Improvement simulations
-   Latest Express Entry draw viewer

All core features are free.

Revenue is generated through a one-time paid feature: **"Detailed
Likelihood Analysis"** per specific saved profile.

This document reflects the updated monetization model replacing the
former subscription structure.

------------------------------------------------------------------------

# 2. Product Vision

Canada App aims to provide clarity, transparency, and structured insight
into Canadian immigration pathways without offering legal advice.

The product is: - Educational - Deterministic - Transparent -
Trust-driven - Not an immigration consultancy

------------------------------------------------------------------------

# 3. Target Market

Primary Users: - Skilled professionals exploring immigration to Canada -
Express Entry candidates - Early-stage immigration planners -
Individuals comparing provincial opportunities

------------------------------------------------------------------------

# 4. Core Functional Requirements (Free Features)

The following features must remain fully accessible to all users (guest
and registered):

## 4.1 Immigration Questionnaire

-   Multi-step wizard with two user-selectable flows:
    -   Basic/Simple Wizard (novice-first and plain-language)
    -   Advanced Wizard (full-detail and expert-friendly)
-   Personal information
-   Education and ECA
-   Language scores
-   Work experience
-   Job offer status
-   Provincial preference
-   Remote/rural willingness selection

### 4.1.1 Basic/Simple Wizard Requirements (New)

-   Default entry for first-time and guest users.
-   Uses plain-language prompts and avoids acronym-heavy labels by default.
-   Supports "Not sure yet" responses for selected fields with conservative deterministic assumptions.
-   Uses fewer required controls than the advanced flow for first calculation.
-   Shows a transparent "How this estimate was derived" summary before result submission.
-   Allows switching to Advanced Wizard without losing already-entered data where mapping is possible.
-   Remains fully free and does not require payment to complete or view core results.

### 4.1.2 Advanced Wizard Requirements

-   Preserves full-detail inputs and existing explainability depth for experienced users.
-   Must remain available from wizard start and from an in-flow "Switch to advanced" action.

## 4.2 CRS Score Estimation

-   Total CRS score
-   Score breakdown by category

## 4.3 Federal Eligibility Signals

-   Canadian Experience Class (CEC)
-   Federal Skilled Worker (FSW)
-   Federal Skilled Trades (FST)

Clearly labeled as educational estimates.

## 4.4 Provincial Signals

-   Explicit province names displayed
-   Signal level (High / Moderate / Low / Unlikely)
-   Short explanation per province

Remote filtering rule: - Provinces with strong rural/regional pathways
appear only if the user selects willingness to live in remote areas.

## 4.5 Improvement Simulations

-   Language score impact
-   ECA completion impact
-   Additional Canadian experience impact

## 4.6 Latest Draw Viewer

-   Displays most recent Express Entry draw information
-   Clearly sourced from official IRCC information

------------------------------------------------------------------------

# 5. User Account Requirements

## Guest Users

-   Can complete full simulation
-   Cannot permanently save history
-   Results stored only locally in browser

## Registered Users

-   Can save multiple profiles
-   Can access simulation history
-   Can recalculate saved profiles

------------------------------------------------------------------------

# 6. Monetization Strategy (Updated)

## 6.1 Revenue Model

Canada App generates revenue via:

### One-Time Paid Feature:

**Detailed Likelihood Analysis (Per Profile)**

There is no subscription model. There are no premium feature tiers.

------------------------------------------------------------------------

## 6.2 Detailed Likelihood Analysis --- Definition

This is a deeper structured evaluation of a specific saved profile.

It includes:

-   Expanded CRS competitiveness assessment
-   Deeper provincial reasoning
-   Strength and weakness breakdown
-   Structured risk flags
-   Scenario sensitivity commentary
-   Remote pathway alignment review (if applicable)

This analysis: - Is deterministic - Is educational - Is not legal
advice - Does not guarantee immigration approval

------------------------------------------------------------------------

## 6.3 Purchase Flow Requirements

-   User must have a saved profile
-   User clicks "Request Detailed Likelihood Analysis"
-   Stripe checkout is initiated
-   Upon successful payment confirmation:
    -   A structured analysis is generated
    -   A detailed report is delivered via email
    -   The report is linked to that specific profile
-   Users may purchase multiple analyses for different profiles

------------------------------------------------------------------------

## 6.4 Payment Integrity Requirements

-   Report generation only after confirmed payment
-   Payment must be verified server-side
-   Duplicate report generation without new payment must be prevented
-   Payment reference must be stored for audit purposes

------------------------------------------------------------------------

# 7. UX Requirements for Monetization

## 7.1 Results Dashboard

The dashboard must:

-   Display all free insights clearly
-   Include a visible but non-intrusive CTA: "Request Detailed
    Likelihood Analysis"

## 7.2 Trust Requirements

-   No exaggerated claims
-   No approval guarantees
-   Clear statement: "This analysis is educational and does not
    constitute immigration advice."

## 7.3 Wizard Confidence and Monetization Guardrails (New)

-   The Basic/Simple Wizard must focus on confidence and comprehension, not monetization pressure.
-   No paid CTA placement before first free result is shown.
-   Paid CTA remains "Request Detailed Likelihood Analysis" and appears only on result/dashboard surfaces.
-   Free result value must remain complete enough for users to make an informed next step.

------------------------------------------------------------------------

# 8. Data Requirements

The system must support:

-   User entity
-   Profile entity
-   Calculation result entity
-   Detailed analysis entity
-   Payment reference tracking
-   Audit trail timestamps

The detailed analysis must remain permanently accessible once purchased.

------------------------------------------------------------------------

# 9. Non-Functional Requirements

-   Deterministic logic only
-   Clear separation between free and paid depth
-   Secure payment verification
-   Scalable storage for report history
-   Clean data separation between profile and analysis

------------------------------------------------------------------------

# 10. Success Metrics

-   Wizard completion rate
-   Basic Wizard start rate
-   Basic Wizard completion rate
-   Basic-to-Advanced switch rate
-   Advanced-to-Basic switch rate
-   Time to first completed estimate
-   Profile save rate
-   Detailed Analysis CTA click rate
-   Payment conversion rate
-   Report open rate
-   Repeat purchase rate
-   Revenue per user

------------------------------------------------------------------------

# 11. Out of Scope

-   Legal consulting
-   Case document review
-   Subscription model
-   AI-based immigration advisor
-   Guaranteed eligibility predictions

------------------------------------------------------------------------

# 12. Compliance & Risk Positioning

Canada App must:

-   Clearly position itself as an educational estimation tool
-   Avoid legal advice language
-   Avoid interpretation of complex individual scenarios
-   Avoid misleading probability claims

------------------------------------------------------------------------

# 13. Strategic Impact of Monetization Change

This shift from subscription to one-time paid analysis:

-   Reduces product complexity
-   Eliminates subscription churn risk
-   Increases user trust
-   Simplifies feature access
-   Aligns monetization with high-value insight delivery

------------------------------------------------------------------------

# 14. Planned Feature Definition: Basic/Simple Wizard (Novice Confidence)

## 14.1 Positioning Decision

-   Add a free Basic/Simple Wizard mode to reduce novice drop-off caused by advanced input complexity.
-   Position this as a confidence-first onboarding path, not as a reduced-quality paid funnel.
-   Preserve trust-first positioning: educational estimation, deterministic output, no legal advice.

## 14.2 Free vs Paid Boundary Definition

-   Free remains:
    -   complete wizard completion path (Basic or Advanced)
    -   CRS estimate and core breakdown
    -   educational interpretation surfaces already defined in free scope
-   Paid remains:
    -   one-time per-profile "Detailed Likelihood Analysis" only after explicit checkout and confirmed payment
-   The Basic/Simple Wizard does not remove or hide free core value.

## 14.3 Feature Candidate and Vertical Slice Selection

-   Selected feature: Basic/Simple Wizard mode for initial assessment.
-   Why now: existing wizard breadth is strong but intimidating for less experienced users; this slice improves completion and trust while preserving current monetization boundaries.
-   Implementable slice target: 1-3 days for a senior cross-functional team.

## 14.4 User Story and Scope

-   User story:
    -   As a first-time immigration explorer, I want a simpler version of the questionnaire so I can complete an estimate confidently without advanced domain knowledge.
-   In scope:
    -   mode selection at wizard start (`Basic` and `Advanced`)
    -   Basic mode with plain-language prompts and fewer mandatory fields
    -   deterministic mapping from Basic responses to existing scoring payload
    -   explainability note for assumptions used when user selects "Not sure yet"
    -   switch-to-advanced action with best-effort data carry-forward
-   Out of scope:
    -   changes to CRS ruleset logic
    -   changes to pricing or monetization model
    -   paid-report generation or payment flow changes
    -   legal/policy advisory interpretation
-   Preconditions:
    -   existing CRS wizard and estimate API remain operational
    -   existing free/paid boundary remains unchanged
-   User steps:
    -   user lands on questionnaire and chooses `Basic` (default) or `Advanced`
    -   user completes simplified questions in Basic mode
    -   user reviews assumption summary and submits for estimate
    -   user sees free result and may optionally switch to Advanced for more precision
-   Expected result:
    -   novice users complete first estimate faster and with higher confidence, without reducing free value or introducing misleading claims

## 14.5 Messaging Guardrails

-   Required trust statement in Basic flow:
    -   "This estimate is educational and not legal advice."
-   Required expectation statement:
    -   "This tool does not guarantee an invitation or approval."
-   Prohibited messaging:
    -   any wording that implies guaranteed outcomes, official endorsement, or legal recommendation

## 14.6 Acceptance Criteria

1. A first-time user can start and complete the Basic/Simple Wizard without interacting with advanced terms that are not explained in plain language.
2. Users can switch from Basic to Advanced mode before submission, and all compatible answers are retained.
3. Basic-mode "Not sure yet" answers are mapped to explicit deterministic defaults and surfaced in an assumptions summary visible before submission.
4. First free result is available without any paid prompt blocking completion of the estimate flow.
5. Paid CTA appears only after free result surfaces and preserves existing trust-safe language.
6. Basic flow displays at least one explicit non-legal trust statement and one no-guarantee statement.
7. Event tracking records mode start, mode completion, mode switch, and post-result CTA click behavior.

## 14.7 Risks and Mitigations

-   Risk: Oversimplification reduces estimate quality or user trust.
-   Mitigation: Show assumptions summary and clear "switch to advanced for precision" path.
-   Risk: Basic flow cannibalizes paid conversion by over-delivering detail.
-   Mitigation: Keep free core value complete but reserve deeper profile-specific scenario depth for paid detailed analysis only.
-   Risk: Users misread simplified output as legal advice.
-   Mitigation: Keep persistent educational/non-legal disclaimers across wizard and result surfaces.

## 14.8 Dependency Plan

-   Needs ProductStrategy: yes (define boundary and trust-safe CTA sequencing).
-   Needs UX: yes (plain-language interaction model and mode-switch behavior).
-   Needs DB Modeler: no (no new persistence entity required for this slice).
-   Needs Domain Expert: no (no new immigration rules invented; existing deterministic rules reused).
-   Needs Rules Engine: no (mapping uses existing ruleset inputs).
-   Needs Fullstack: yes (wizard mode state, mapping contract, UI behavior).
-   Needs Analytics: yes (funnel instrumentation for novice mode performance).

## 14.9 Conversion Triggers to Instrument

-   `wizard_basic_started`
-   `wizard_basic_completed`
-   `wizard_mode_switched` (properties: fromMode, toMode, stepId)
-   `wizard_assumption_summary_viewed`
-   `estimate_generated_after_basic`
-   `detailed_analysis_cta_clicked_post_basic_result`
-   `profile_saved_after_basic_result`

------------------------------------------------------------------------

**End of Document --- Canada App BRD v1.2**
