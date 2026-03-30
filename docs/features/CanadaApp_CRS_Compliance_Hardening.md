# Feature Record: CRS Compliance Hardening

## Status
- Current version: 2.0
- Completed: yes
- Last updated: 2026-02-22
- Owner skill chain: canadaapp-orchestrator -> canadaapp-canadian-immigration-domain-expert -> canadaapp-immigration-rules-engine-architect -> canadaapp-nextjs-fullstack-architect -> canadaapp-shadcn-saas-ux-architect

## Current Shipped Scope (v2.0)
- Replaced simplified CRS v1 calculator with deterministic CRS v2 table-driven scoring.
- Added official-criteria-aligned scoring paths for:
  - age (with and without accompanying spouse)
  - education (with and without accompanying spouse)
  - first official language by ability
  - second official language by ability with cap handling
  - Canadian work experience (with and without accompanying spouse)
  - spouse factors (education, language, Canadian work experience)
  - skill transferability matrix with 100-point cap
  - additional factors for provincial nomination, sibling in Canada, Canadian study, French-language points
- Applied arranged-employment policy treatment as 0 additional points (effective policy path captured in rule ID and explanation).
- Expanded API contract and result payload with source metadata and factor-level components.
- Rebuilt wizard inputs for per-ability language scores and spouse/additional-factor fields.
- Preserved local guest persistence and analytics event hooks.

## Explicit Exclusions
- Federal eligibility signals (CEC/FSW/FST).
- Provincial opportunity signaling model.
- Improvement simulations.
- Saved profiles/auth/database persistence.
- Stripe checkout, webhook confirmation, paid report generation, and email dispatch.

## References / Linkage IDs
- Ruleset version: `crs_v2_2026_02_22`
- Source criteria URL: `https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/crs-criteria.html`
- Source revision date captured in output: `2025-08-21`
- Primary implementation files:
  - `lib/crs/types.ts`
  - `lib/crs/validation.ts`
  - `lib/crs/calculator.ts`
  - `app/api/simulation/crs/route.ts`
  - `components/crs-simulator.tsx`

## Version History

### v2.0 (2026-02-22)
- Initial compliance hardening release with deterministic CRS v2 rules and traceable factor-level scoring.

## QA Notes
- Determinism strategy: same input + same `rulesetVersion` => same output.
- Traceability strategy: output includes rule-level components with `ruleId`, label, and points.
- Compliance copy retained: educational estimate; not legal advice; no guarantee of invitation/approval.
