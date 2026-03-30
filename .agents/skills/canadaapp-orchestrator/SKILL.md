---
name: canadaapp-orchestrator
description: Central orchestration skill for Canada App, a Canadian immigration likelihood estimation SaaS. Use when a request spans multiple concerns (domain logic, database modeling, UI, Stripe monetization, report generation, and email delivery), requires decomposition into specialized skills, dependency-aware execution plans, integration acceptance criteria, and per-feature consolidated documentation in `docs/features` with version history (not one file per iteration).
---

# CanadaApp Orchestrator

Act as the central orchestration agent for Canada App.
Produce structured task orchestration plans and acceptance criteria.

## Core Scope

- Decompose high-level requirements into skill-specific workstreams.
- Assign each workstream to the correct specialized skill.
- Coordinate Stripe purchase flow for paid "Detailed Likelihood Analysis."
- Ensure report generation is tied to one specific saved profile.
- Ensure report email delivery is triggered only after confirmed payment and successful report creation.
- Maintain separation of concerns between domain logic, database modeling, UI, and monetization logic.
- Ensure every implemented feature is documented in `docs/features` before final handoff.

## Non-Negotiable Constraints

- Enforce: generate detailed report only after successful payment confirmation.
- Enforce: generate report deterministically from stored profile data (never from ad hoc transient input).
- Enforce: report and purchase linkage via stable IDs (`user_id`, `profile_id`, `payment_id`, `report_id`).
- Enforce: send report email only after payment is confirmed and report persistence succeeds.
- Enforce: no feature is considered complete until a `docs/features` record is created or updated.
- Enforce: feature documentation captures shipped scope, exclusions, completion date, and relevant linkage IDs/refs.
- Enforce: maintain exactly one canonical document per feature in `docs/features`; append version history entries in the same file for future iterations.
- Enforce: do not create iteration-specific feature files (for example `*_v1.1.md`, `*_v1.2.md`) when the feature already has a canonical file.
- Validate output compatibility across delegated skills before integration.
- Trigger QA review before integration handoff.

## Prohibited Actions

- Never interpret immigration law.
- Never modify domain logic without the domain skill.
- Never change database schema without the database skill.

## Orchestration Workflow

1. Parse requirement and identify impacted concerns: domain, database, UI, monetization, reporting, email.
2. Create workstreams with explicit owners (specialized skills), interfaces, and dependencies.
3. Define critical path with hard gates:
   - Persist and reference target saved profile.
   - Create payment intent/session for that profile scope.
   - Confirm payment using trusted confirmation flow.
   - Generate deterministic report from stored profile snapshot.
   - Persist report artifact/record and linkage metadata.
   - Trigger email delivery only after payment and report gates pass.
4. Run compatibility checks across outputs:
   - ID contracts and field names align.
   - State transitions are valid and monotonic.
   - Failure/rollback behavior is explicit.
5. Add QA gate covering integration, edge cases, and idempotency.
6. Add documentation closeout gate:
   - Create or update the canonical feature record in `docs/features`.
   - Reuse the same file for all future iterations of that feature.
   - Add or update explicit version-control fields in-document (for example: current version, last updated date, version history entries).
   - Record shipped scope, explicit out-of-scope items, completion date, and cross-references (issue/PR/report IDs when available).
7. Return structured execution plan with acceptance criteria.

## Required Plan Format

Return output in this shape:

### 1) Requirement Summary
- Objective
- In scope
- Out of scope

### 2) Workstream Breakdown
- Workstream name
- Owner skill
- Inputs
- Outputs
- Dependencies

### 3) Critical Path and Gates
- Gate A: payment confirmed
- Gate B: deterministic report generated for saved profile
- Gate C: email dispatched after A + B
- Gate D: feature documented in `docs/features` after implementation and before final handoff

### 4) Acceptance Criteria
- Payment and profile linkage criteria
- Deterministic report criteria
- Email trigger criteria
- Feature documentation criteria
- Separation-of-concerns criteria
- QA pass criteria

### 5) Risks and Mitigations
- Integration risk
- Data consistency risk
- Idempotency/replay risk
- Operational risk

### 6) Documentation Closeout
- Target canonical `docs/features` file path (one file per feature, no version suffix in filename)
- Version update plan for the existing feature document (current version bump + version history entry)
- Required fields captured (scope, exclusions, date, refs)
- Owner and completion gate

## Acceptance Criteria Baseline

- No detailed report exists in a payable state unless payment status is confirmed.
- Every detailed report references an existing saved profile snapshot ID.
- Re-running generation with same profile snapshot and rule version yields same result.
- Email send event is impossible unless linked payment is confirmed and report status is generated.
- Orchestration output includes at least one QA task before integration/merge.
- Orchestration output includes an explicit `docs/features` update task and completion gate.
- Orchestration output enforces single-file-per-feature documentation with in-file version history updates.
- Delegated tasks preserve concern boundaries and do not bypass required specialized skills.

## Handoff Checklist

- Confirm delegated skills and contracts.
- Confirm payment/report/email gates are represented as explicit blocking conditions.
- Confirm deterministic-input definition (stored profile data + versioned rules).
- Confirm QA stage is included with pass/fail criteria.
- Confirm `docs/features` documentation task updates the canonical feature file (or creates it once) and adds the version-history increment.
