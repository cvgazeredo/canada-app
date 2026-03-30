
# 🇨🇦 Canada App — Codex Skills Workflow (End-to-End)

## Version 2.0 — Including Feature Selection Skill

This document defines the complete operational workflow for implementing features in **Canada App** using Codex Skills.

Monetization Model:
- All core insights are FREE
- Revenue comes from a one-time paid “Detailed Likelihood Analysis” per saved profile
- Payment via Stripe
- Report delivered via email after confirmed payment

---

# 🧭 OVERVIEW

Every feature must pass through structured stages to ensure:

- Alignment with BRD
- Deterministic logic
- Clean separation of concerns
- No legal advice risks
- High engineering quality
- Monetization integrity (if applicable)

---

# 🔹 STEP 0 — FEATURE SELECTION (NEW)

## Skill:
`CanadaApp_FeatureSelector`

### Purpose
Select the next feature to build and define it clearly before any orchestration begins.

### Inputs
- Backlog list
- Rough idea
- User feedback
- Metrics (optional)

### Outputs (Structured Feature Packet)
- Selected feature
- Why this one now
- User story
- In-scope / Out-of-scope
- Preconditions
- User flow
- Acceptance criteria
- Risks & mitigations
- Dependency flags
- Handoff package for Orchestrator

### Rule
No feature moves forward without passing this step.

---

# 🔹 STEP 1 — ORCHESTRATION

## Skill:
`CanadaApp_Orchestrator`

### Purpose
Break the selected feature into structured work packages.

### Inputs
Feature packet from Step 0.

### Outputs
- Work Packages (WP1, WP2, …)
- Skill owner per WP
- Execution order
- Acceptance criteria validation
- Risk identification
- Integration strategy

---

# 🔹 STEP 2 — PRODUCT DEFINITION

## Skill:
`CanadaApp_ProductStrategy`

### Purpose
Refine feature scope, monetization alignment, and trust positioning.

### Outputs
- Final acceptance criteria
- UX positioning guidance
- Messaging guardrails
- Explicit non-goals

---

# 🔹 STEP 3 — UX/UI SPECIFICATION

## Skill:
`CanadaApp_shadcn_SaaS_UX_Architect`

### Purpose
Define UI layout, states, and interaction model.

### Outputs
- Screen/component structure
- State definitions (loading, error, success)
- CTA positioning
- Mobile responsiveness notes
- Copy guidance

---

# 🔹 STEP 4 — DATA MODELING (IF REQUIRED)

## Skill:
`CanadaApp_Database_Modeler_Prisma_Architect`

### Purpose
Design schema changes or confirm no schema updates required.

### Outputs
- Prisma model changes
- Relationship definitions
- Idempotency logic (if payment-related)
- Migration notes

---

# 🔹 STEP 5 — DOMAIN VALIDATION (IF REQUIRED)

## Skill:
`CanadaApp_Canadian_Immigration_Domain_Expert`

### Purpose
Ensure domain correctness and compliance-safe language.

### Outputs
- Approved terminology
- Required disclaimers
- Flagged risks
- Clarified rule boundaries

---

# 🔹 STEP 6 — DETERMINISTIC LOGIC (IF REQUIRED)

## Skill:
`CanadaApp_Immigration_Rules_Engine_Architect`

### Purpose
Implement or adjust deterministic rule logic.

### Outputs
- Updated rule definitions
- Input/output contracts
- Version tagging guidance
- Test coverage plan

---

# 🔹 STEP 7 — IMPLEMENTATION

## Skill:
`CanadaApp_NextJS_Fullstack_Architect`

### Purpose
Build the feature in the codebase.

### Outputs
- UI components
- Route handlers
- Validation schemas (Zod)
- Stripe integration (if applicable)
- Webhook processing (if applicable)
- Email trigger wiring (if applicable)

---

# 🔹 STEP 8 — ANALYTICS INSTRUMENTATION

## Skill:
`CanadaApp_SaaS_Analytics_Strategist`

### Purpose
Track measurable outcomes of the feature.

### Outputs
- Event names and schema
- Funnel metrics
- Conversion indicators
- KPI definitions

---

# 🔹 STEP 9 — QUALITY GATES

Before merge, verify:

- Happy path works
- Error states work
- Validation blocks invalid inputs
- Auth boundaries enforced
- Paid fulfillment is idempotent
- No misleading immigration language
- Mobile UX acceptable
- Logs for payment/email failures exist

---

# 🔹 STEP 10 — FINAL RESULT (DONE CRITERIA)

A feature is complete when:

- All acceptance criteria met
- UX matches spec
- Domain validated (if applicable)
- DB migrations applied safely
- Analytics active
- Feature merged to main branch
- Short demo script created

---

# 📦 STANDARD EXECUTION TEMPLATE

For each feature:

1) FeatureSelector  
2) Orchestrator  
3) ProductStrategy  
4) UX  
5) DB Modeler (if needed)  
6) Domain Expert (if needed)  
7) Rules Engine (if needed)  
8) Fullstack Implementation  
9) Analytics  
10) QA  
11) Merge  

---

# 🎯 OPERATING PRINCIPLES

- Keep features small (1–3 days)
- Acceptance criteria first
- Deterministic logic only
- No subscription model
- No legal advice language
- Stripe fulfillment must be idempotent
- Email sent only after confirmed payment
- Remote province filtering must respect wizard answer

---

**End of Document — Canada App Codex Workflow v2.0**
