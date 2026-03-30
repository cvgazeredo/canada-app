# Feature Record: Guest CRS Wizard

## Status
- Current version: 2.38
- Completed: yes
- Last updated: 2026-03-11
- Owner skill chain: canadaapp-orchestrator -> canadaapp-product-strategy -> canadaapp-shadcn-saas-ux-architect -> canadaapp-nextjs-fullstack-architect -> canadaapp-saas-analytics-strategist

## Current Shipped Scope (v2.38)
- Multi-step guest CRS estimate wizard with deterministic scoring and explainable breakdown.
- Validation on client progression and API submission.
- Education-context handling with ECA status support.
- First and second official language handling with UI constraints:
  - duplicate first/second language selections are prevented
  - conflicting restored selections are normalized to a valid state
- Spouse-factor UX integrated by section with independent optional controls:
  - spouse education in education section
  - spouse language in language section
  - spouse Canadian experience in experience section
  - each spouse factor can be independently added or skipped
- Optional spouse UX messaging that clearly states spouse factors are not mandatory, but can improve estimate quality.
- Compliance-safe educational disclaimer and explanatory notes.
- Lean educational/informational UX refresh:
  - cleaner wizard header with concise context chips
  - per-step guidance panel with focused instructional copy
  - compact ECA and CLB/NCLC informational disclosures
  - clearer review/result informational framing with less copy noise
- Acronym clarity improvements for first-time users:
  - expanded CRS, ECA, and PR terms in key UI labels
  - language guidance now explains CLB/NCLC and references IELTS/CELPIP/TEF/TCF conversion context
  - education and review labels rewritten in plain language
- Reduced visual density with progressive disclosure:
  - guidance/help content is now optional via a `Show guidance` toggle
  - term glossary moved into a collapsed helper section
  - step-level helper notes remain available for beginners without adding default clutter for experienced users
- Language points alignment fix:
  - corrected first official language CLB 6 per-ability scoring to official CRS values
  - spouse accompanying path: 8 points per ability
  - spouse non-accompanying path: 9 points per ability
- Official language test score alignment:
  - added exam-score input mode with auto-conversion to CLB/NCLC by ability
  - supports IELTS General (decimal band scores), CELPIP-General, PTE Core, TEF Canada, and TCF Canada
  - preserves CLB/NCLC direct-entry mode for advanced users
- Language UX simplification for mixed experience users:
  - added beginner-friendly self-assessment mode (`starter`, `intermediate`, `advanced`, `expert`) mapped to conservative CLB/NCLC equivalents
  - changed CLB mode to one whole-field CLB/NCLC value per language factor (first, second, spouse) instead of per-ability manual entry
  - kept official exam mode as advanced path with per-ability score entry and deterministic CLB conversion
- CLB/NCLC cap alignment fix:
  - CLB wizard options and validation are now capped at 10
  - migrated out-of-range legacy local values down to valid 0-10 bounds
- Language-step informational simplification:
  - removed verbose language quick-note block
  - replaced with one concise, mode-specific helper line
  - trimmed repeated explanatory text in self-assessment and exam subsections
- Language-step relevance copy pass:
  - removed obvious/instructional noise (for example first-vs-second-language redundancy)
  - replaced with domain-relevant context ("Canada has two official languages: English and French.")
- Language-step duplicate copy cleanup:
  - removed repeated language-context text from the same step surface
  - kept a single contextual source to reduce visual repetition
- Language guidance prominence tuning:
  - made `Show guidance` control state clearer (on/off status + stronger toggle styling)
  - increased prominence of mode-specific informational messages using compact callout styling
  - improved visibility of self-assessment CLB result chips without adding layout noise
- Language-step icon affordance refinement:
  - added traditional icon cues to guidance controls, helper callouts, and estimate chips
  - reduced repeated helper copy while preserving core context for both beginner and experienced users
- Language selection context placement:
  - moved official-languages informational note to the top-right above first/second language selectors
  - avoided duplicate wording when guidance mode is enabled
- Language selection context position update:
  - moved the official-languages informational note to appear directly below the first/second language selector row
- Language helper copy simplification:
  - removed low-value exam-mode detail text and replaced with concise mode guidance
- Language-step copy quality refinement:
  - improved official-language context copy with score-impact framing
  - rewrote mode and optional-state helper texts to be simpler and more user-relevant
- Language-step optional-spouse consistency fix:
  - spouse language now defaults to true zero values (not implicit CLB 4 prefill)
  - optional spouse language remains collapsed unless explicitly added or previously completed
- Exam-mode completeness and explainability hardening:
  - exam mode now requires all ability exam scores before progressing
  - missing exam abilities return field-level validation messages on the same inputs
  - exam helper text is shown inline for each exam block (IELTS/CELPIP/PTE/TEF/TCF context)
- Language provenance contract extension:
  - request payload now includes `languageInputEvidence` capturing input mode, source path, raw exam scores, and converted CLB/NCLC values
  - result payload now echoes `languageInputEvidence` to preserve deterministic and support-traceable decision context
- Step 4 experience-and-factors UX architecture update:
  - converted work-experience year inputs to bounded select controls for whole-year deterministic entry
  - regrouped Step 4 into focused surfaces: work experience, high-impact factors, and other factors
  - upgraded binary factor fields to explicit yes/no radio groups for faster scanning and lower interaction cost
- Step 4 deterministic explainability extension:
  - result payload now includes `step4Contribution` with rule-linked point lines and human-readable reason strings
  - `step4Contribution` exposes raw Step 4-linked points and transferability-cap state for transparent pre-submit interpretation
- Step 4 guidance and dependency clarity improvements:
  - highlighted high-impact pathways (for example provincial nomination) directly in-field
  - added explicit trade-certificate dependency messaging tied to language thresholds
  - tightened arranged-employment policy note with concise, ruleset-aligned wording
- Preview-surface simplification pass:
  - removed Step 4 in-step provisional impact panel from the wizard UI
  - removed Step 3 preview-style estimate/conversion badges to keep step surfaces input-focused
- Step 5 review and result-detail UX refinement:
  - replaced dense review list with sectioned review cards and per-section edit jump actions
  - improved label readability with user-facing values (not internal enum IDs)
  - added result freshness status to indicate when form inputs changed after the latest calculation
  - grouped result components by rule namespace for clearer explainability structure
  - added top-contributor summary and mobile-friendly component rendering
  - improved result/status accessibility with `aria-live` status announcements
- Step 5 and result visual simplification pass:
  - reduced Step 5 review cards to core decision inputs only
  - removed low-value language/exam detail from default review view
  - simplified result header copy and reduced always-visible metadata
  - moved detailed rule-level scoring and ruleset/source metadata into a collapsed disclosure
- Result emphasis and tier-visibility enhancement:
  - introduced a high-contrast result hero that prioritizes total CRS at first glance
  - promoted competitiveness tier into a prominent, tier-colored badge with contextual guidance
  - reorganized breakdown cards as secondary supporting detail after score+tier
- Result over-density reduction:
  - simplified default result view to score + tier only
  - moved interpretation and full breakdown cards into `Detailed scoring breakdown`
- Local persistence for guest flow and last result.
- Dual-mode wizard onboarding for mixed experience users:
  - added `Basic / Simple` and `Advanced` mode selector at wizard entry, with in-flow mode switching
  - default mode set to `Basic / Simple` for first entry
  - mode switching preserves compatible existing answers and records explicit mode-switch analytics
- Wizard-mode selector UX refinement:
  - moved mode control into the step toolbar for better contextual placement
  - replaced segmented buttons with a compact Basic/Advanced switch-style toggle
  - implemented switch using native checkbox control styled with Tailwind `peer` utilities
  - removed the standalone mode-selection block from the hero area to reduce visual weight
  - retained mode-switch behavior and accessibility semantics (native form control + explicit labels)
- Wizard header simplification:
  - removed the standalone top `Immigration First Assessment / CRS Estimate Wizard` hero section
  - kept glossary support by moving `Need help with terms?` into the main wizard card header area
- Wizard title continuity:
  - added a compact title back inside the main wizard card (`Immigration Assessment Wizard` in Basic, `CRS Estimate Wizard` in Advanced)
  - kept supporting educational disclaimer line in the same compact header
- Basic-mode shorter flow:
  - reduced Basic mode from 5 steps to 3 steps by merging related sections
  - merged Basic profile and education into one first step
  - merged Basic language into the second step (previously third)
  - merged Basic experience/factors into the third step (previously fourth)
  - removed Basic-mode Review step surface to shorten completion path
  - kept Advanced mode at 5 steps with full Review step intact
- Basic-result layout polish:
  - aligned `Competitiveness tier` badge on the same row as the Basic outcome title (for example `Early-stage profile`)
  - kept non-technical Basic summary copy unchanged
- Result refresh automation and notification:
  - removed manual `Refresh` button from the result header
  - when inputs change after calculation, result now auto-recalculates in the background
  - added native in-app toast confirmation after successful auto-update (`Final results updated based on your new input.`)
  - updated stale-result save/checkout messages to reflect automatic updates (no manual refresh instruction)
- Basic/Simple novice-confidence flow:
  - simplified Basic language and experience surfaces for first-time users with plain-language prompts
  - optional spouse detail entry in Basic mode now routes users to Advanced mode for full precision input
  - conservative policy defaults are applied internally where Basic-mode questions are intentionally hidden
- Basic/Simple scope tightening for lower cognitive load:
  - removed marital-status and spouse-pathway questions from Basic mode input steps
  - Basic mode now deterministically assumes single-applicant pathway (no spouse-factor capture in Basic)
  - removed ECA question from Basic mode input steps
  - Basic mode now deterministically assumes conservative ECA status (`no_valid_eca_or_pending`)
  - these assumptions stay internal to Basic mode and are not shown as technical checklist items
- Basic/Simple no-surface policy for marital/ECA:
  - removed all Basic-mode UI surfaces that referenced marital pathway or ECA context
  - removed marital/ECA references from Basic review cards and Basic guidance/help surfaces
  - kept deterministic defaults internal to Basic-mode payload generation without exposing those questions in Basic UI
- Basic/Simple further simplification:
  - removed `Provincial nomination` question from Basic Step 4 (kept in Advanced mode)
  - Basic mode now applies conservative default `hasProvincialNomination = false`
  - removed Basic first-language `Not sure yet` checkbox (`Starter / CLB-NCLC 4`) so users choose from explicit self-assessment levels
- Basic/Simple education-input cleanup:
  - removed Basic education `Not sure yet` fallback checkbox (`Secondary school`)
  - Basic mode now requires explicit education-level selection in Basic flow
- Basic/Simple first-assessment result experience:
  - Basic-generated results no longer display numeric CRS score or technical scoring breakdown surfaces
  - Basic-generated results now show plain-language first-assessment outcome messaging
  - updated Basic-mode result heading and helper copy to avoid technical wording
  - technical scoring breakdown remains available in Advanced-generated results only
- Post-result mode-switch reliability fix:
  - switching from Basic result to Advanced mode now clears prior mode-bound result state and returns the wizard to Step 1
- Profession field addition (IRCC market categories):
  - added required `Profession area` field in Step 1 for Basic and Advanced flows
  - profession options align with IRCC category-based labor market groupings (healthcare/social services, STEM, trades, agriculture/agri-food, education, other/not sure)
  - profession category is now validated server-side and persisted in wizard payload contract
- Basic-mode Step 4 checkbox removal (`0 years` defaults):
  - removed remaining Basic-mode `Not sure yet. Use conservative default (0 years).` checkboxes for Canadian and foreign work experience
  - Basic Step 4 experience selects now always accept explicit user choice without fallback-toggle controls
- Basic-mode result simplification:
  - removed Basic-result `Switch to advanced mode` button
  - removed Basic-result copy that invited switching to Advanced for full scoring breakdown
- Deterministic Basic-mode defaults handling:
  - kept deterministic Basic-mode defaults mapping before validation/payload generation
  - assumptions remain internal and are reflected in payload signature and stale-result detection
  - removed Step 5 assumptions-summary surface in Basic mode to keep the experience non-technical
- Basic-mode analytics instrumentation:
  - added `wizard_basic_started`
  - added `wizard_basic_completed`
  - added `wizard_mode_switched`
  - added `estimate_generated_after_basic`
  - added `detailed_analysis_cta_clicked_post_basic_result`
  - added `profile_saved_after_basic_result`
- Provincial likelihood signals v1 (free):
  - added Step 4 province-preference inputs (up to 3 selected provinces/territories) for Basic and Advanced paths
  - added Step 4 remote/rural willingness input for deterministic regional filtering
  - added deterministic `provincial_v1_2026_03_08` signal module using competitiveness tier, profession category, province preferences, and remote/rural willingness
  - added province cards on result surfaces with signal level (`High/Moderate/Low/Unlikely`) and short educational explanations
  - added remote/rural filter behavior that hides regional-focused provinces when remote/rural willingness is set to `No`
  - added provincial signals display on saved profile detail pages, including fallback handling for older snapshots without provincial-signal payloads
  - added analytics events: `provincial_signals_viewed`, `province_preference_selected`, `province_card_expanded`
- Provincial-step flow split and opt-out control:
  - moved provincial preferences into a dedicated step in both Basic and Advanced wizard flows
  - added top-of-step switch (`Include Provincial Program Signals`) with default `on`
  - when switched off, province selection controls are hidden in the step and provincial signal cards are hidden from result surfaces

## Explicit Exclusions
- No auth/profile persistence in database.
- No federal eligibility module (CEC/FSW/FST) beyond current estimate scope.
- No province-specific stream-level eligibility or invitation prediction model.
- No checkout/payment/report/email delivery flows.

## References / Linkage IDs
- Ruleset versions used in lifecycle:
  - `crs_v1_2026_02_22` (initial wizard baseline)
  - `crs_v2_2026_02_22` (compliance-aligned scoring generation used by current wizard path)
  - `provincial_v1_2026_03_08` (deterministic provincial likelihood signal model)
- Language-equivalency source URLs:
  - `https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation/eligibility/language-results.html`
  - `https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/language-requirements/language-testing.html`
- Profession category source URL:
  - `https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/annual-report-parliament-immigration-2025.html`
- Local storage key: `canada_app_guest_crs_v3`
- Local storage payload extensions:
  - `wizardMode`
  - `lastCalculatedWizardMode`
- Primary implementation files:
  - `components/crs-simulator.tsx`
  - `lib/crs/language-conversion.ts`
  - `lib/crs/provincial-signals.ts`
  - `lib/crs/types.ts`
  - `lib/crs/validation.ts`
  - `lib/crs/calculator.ts`
  - `app/api/simulation/crs/route.ts`
  - `app/saved-profiles/[profileId]/page.tsx`

## Version History

### v1.0 (2026-02-22)
- Initial guest CRS wizard release:
  - multi-step questionnaire
  - deterministic estimate API
  - CRS breakdown and competitiveness tier
  - compliance-safe educational messaging
  - local storage persistence and analytics event hooks

### v1.1 (2026-02-23)
- Wizard flow optimization:
  - removed artificial age cap in input path
  - re-sequenced steps for clearer profile -> education -> language -> experience flow
  - spouse pathway selection clarified
  - ECA status captured and reflected in output context
  - second-language fields conditionally rendered
  - improved step-4 validation focus behavior

### v1.2 (2026-02-23)
- Spouse UX and language guardrails:
  - spouse area shown only when relevant to marital/pathway state
  - optional spouse-details controls introduced for defaults-first usage
  - same-language selection for first and second language blocked in UI

### v1.3 (2026-02-23)
- Spouse-factor colocation UX:
  - spouse factors moved next to corresponding main-applicant factors
  - validation checks aligned to new section placement
  - non-mandatory-but-relevant spouse messaging strengthened

### v1.4 (2026-02-23)
- Spouse flow simplification and bugfix hardening:
  - spouse-factor controls made independent per factor
  - ambiguous shared spouse toggle behavior removed
  - language normalization behavior strengthened for normal flow and restored state

### v1.5 (2026-02-23)
- Educational and informational UX refinement:
  - simplified hero copy and context framing for faster scanning
  - added step-specific guidance panel to reduce cognitive load
  - improved ECA/language helper content for relevance and clarity
  - tightened review/result informational notes while preserving compliance-safe messaging

### v1.6 (2026-02-23)
- First-time-user terminology clarity:
  - expanded acronym-heavy labels with plain-language definitions
  - added explicit ECA explanation and practical language-test context
  - reduced dependency on insider immigration abbreviations in-step and on review/result surfaces

### v1.7 (2026-02-23)
- Form de-cluttering for mixed user expertise:
  - introduced optional guidance mode to keep default UI clean
  - moved glossary and explanatory content behind progressive disclosure
  - preserved educational support for inexperienced users while keeping expert flow streamlined

### v1.8 (2026-02-23)
- Language scoring compliance correction:
  - fixed CLB 6 first-official-language per-ability points mapping to align with official CRS criteria tables

### v1.9 (2026-02-23)
- Real exam score support and conversion:
  - introduced official exam entry mode for language factors with deterministic CLB/NCLC conversion
  - aligned UX with real exam scoring patterns, including decimal IELTS band inputs
  - retained per-ability model in CRS payload and scoring engine while improving input realism

### v2.0 (2026-02-23)
- Language factor UX redesign:
  - introduced self-assessment-first flow for inexperienced users with mapped CLB/NCLC estimates
  - reduced CLB mode complexity to one overall CLB/NCLC field per factor
  - preserved advanced exam workflow with explicit per-ability exam scores and converted CLB/NCLC preview

### v2.1 (2026-02-23)
- CLB cap consistency:
  - removed 11/12 from CLB UX options
  - aligned server-side language validation cap with CLB 10 maximum used by the scoring model

### v2.2 (2026-02-23)
- Language step content simplification:
  - reduced informational noise and repeated helper copy
  - made instructional text shorter and strictly dependent on selected language input mode

### v2.3 (2026-02-23)
- Language copy quality refinement:
  - removed obvious low-value guidance text in language selection
  - kept only context-rich copy directly relevant to user decisions in this step

### v2.4 (2026-02-23)
- Language copy deduplication:
  - removed repeated informational line in Step 3 to keep content concise and non-redundant

### v2.5 (2026-02-23)
- Language-step visual hierarchy refinement:
  - made guidance controls and informational messages more visible while keeping the step compact

### v2.6 (2026-02-24)
- Traditional icon cue update:
  - introduced subtle inline icons across guidance state, helper panels, and language informational notes
  - simplified duplicated language helper content to keep the step cleaner and easier to scan

### v2.7 (2026-02-24)
- Language note placement refinement:
  - relocated the official-languages informational note to the top-right area above language selection inputs
  - updated Step 3 guidance tip text to avoid duplicate messaging

### v2.8 (2026-02-24)
- Language note placement correction:
  - repositioned the official-languages informational note to sit directly below the first/second language selectors

### v2.9 (2026-02-24)
- Language helper text refinement:
  - shortened exam-mode helper copy to remove unnecessary implementation detail

### v2.10 (2026-02-24)
- Language copy improvement pass:
  - updated language-step informational copy to be clearer and more outcome-oriented
  - improved optional spouse-language and second-language-none messaging

### v2.11 (2026-02-24)
- Language step UX + rules contract hardening:
  - fixed spouse-language default state so optional really means optional
  - enforced complete exam-score entry in exam mode with field-level error mapping
  - surfaced exam-specific helper text in each exam input block
  - extended API input/output contracts with `languageInputEvidence` for deterministic provenance

### v2.12 (2026-02-25)
- Step 4 UX + rules explainability implementation:
  - redesigned Step 4 layout around work experience, high-impact factors, and other factors
  - switched Step 4 binary toggles to radio groups and year fields to bounded whole-year selects
  - added deterministic `step4Contribution` metadata in CRS result contract and scoring output
  - shipped an in-step provisional Step 4 impact summary with rule-linked points and reason text

### v2.13 (2026-02-25)
- Preview removal and consistency cleanup:
  - removed Step 4 provisional impact panel from the step UI
  - removed similar preview-style estimate/conversion indicators in Step 3 where applicable

### v2.14 (2026-02-25)
- Step 5 and result explainability UX improvements:
  - redesigned Step 5 review surface into scoped summary cards with direct edit navigation by step
  - standardized review values to user-readable labels for marital/language/education/study fields
  - added stale-result detection using payload signature persistence and freshness messaging
  - grouped result components by scoring domain and introduced mobile-first component cards
  - surfaced top positive factors to improve quick interpretation of score drivers
  - added `aria-live` status messaging for error and result freshness announcements

### v2.15 (2026-02-25)
- Step 5 and result cleanup for a cleaner default experience:
  - reduced default Step 5 content density to high-signal inputs
  - simplified result surface to score summary + tier guidance first
  - moved technical scoring breakdown behind a single `Detailed scoring breakdown` disclosure

### v2.16 (2026-02-25)
- Result visual hierarchy and tier UX highlight pass:
  - redesigned the result header into a tier-themed hero card
  - made competitiveness tier visually dominant with color-coded badge styling
  - moved interpretation text below the hero to preserve primary focus on score+tier

### v2.17 (2026-02-25)
- Result simplification pass:
  - reduced default result surface to a minimal hero (total CRS + competitiveness tier)
  - relocated breakdown and interpretation content behind the detail disclosure

### v2.18 (2026-02-27)
- Basic/Simple wizard implementation for novice confidence:
  - added Basic/Advanced mode architecture with start-surface selector and in-flow switching
  - kept Advanced mode intact while simplifying Basic language and factor steps
  - added explicit `Not sure yet` controls with conservative deterministic defaults
  - added pre-submit assumptions summary (`How this estimate was derived`) on review step
  - instrumented Basic-mode funnel and mode-switch analytics events
  - preserved free-first completion flow and post-result paid CTA placement

### v2.19 (2026-02-27)
- Basic-mode question reduction update:
  - removed marital-status and spouse-pathway questions from Basic input steps
  - removed ECA question from Basic input steps
  - enforced deterministic Basic defaults for marital path and ECA status
  - kept assumptions transparent through Step 5 summary and Advanced-switch actions

### v2.20 (2026-02-27)
- Basic-mode visibility hardening:
  - removed all Basic-mode references to marital and ECA questions across wizard steps
  - removed marital and ECA mentions from Basic review and guidance/help surfaces
  - preserved deterministic internal defaults for hidden Basic-mode fields

### v2.21 (2026-02-27)
- Basic-mode input cleanup:
  - removed provincial-nomination prompt from Basic Step 4 and kept it Advanced-only
  - removed first-language starter fallback checkbox from Basic language step
  - preserved deterministic conservative nomination default in Basic payload handling

### v2.22 (2026-02-27)
- Basic-mode education control cleanup:
  - removed Secondary-school fallback checkbox from Basic education step
  - removed related Basic assumption state/summary wiring

### v2.23 (2026-02-27)
- Basic-mode first-assessment presentation update:
  - removed numeric score and technical breakdown visibility for Basic-generated results
  - added plain-language first-assessment outcome card mapped from competitiveness tier
  - kept technical CRS breakdown and rule metadata in Advanced-result path only

### v2.24 (2026-02-27)
- Advanced-switch and profession-field update:
  - fixed post-calculation switch flow by clearing mode-bound result state when switching modes
  - added explicit `Switch to advanced mode` control on Basic result surface
  - added required profession-category field in Step 1 and validation contract

### v2.25 (2026-02-27)
- Basic-mode checkbox and assumptions-surface cleanup:
  - removed Basic Step 4 `Not sure yet. Use conservative default (0 years).` checkboxes for Canadian/foreign work experience
  - removed related Basic assumptions state/persistence wiring
  - removed Basic Step 5 assumptions-summary panel to keep the flow non-technical

### v2.26 (2026-02-27)
- Basic-result switch prompt removal:
  - removed the `Switch to advanced mode` action from Basic result
  - removed Basic-result guidance line that mentioned switching to Advanced for full scoring details

### v2.27 (2026-02-27)
- Wizard mode selection UI/UX improvement:
  - redesigned the Basic/Advanced selector into card-style choices with clearer selected state
  - improved helper copy so users can choose mode by experience level faster
  - clarified mode-switch behavior directly in the selector surface

### v2.28 (2026-02-27)
- Basic-mode step reduction:
  - Basic mode now has 4 steps instead of 5
  - Basic flow no longer shows a dedicated Review step before first assessment calculation
  - Advanced flow remains unchanged with 5-step review-enabled journey

### v2.29 (2026-02-27)
- Basic-mode section merge refinement:
  - reduced Basic mode to 3 steps by merging profile+education into one step
  - remapped Basic language and experience sections into a clearer 3-step sequence
  - kept Advanced step architecture unchanged

### v2.30 (2026-02-27)
- Wizard-mode selector minimalism pass:
  - replaced card-style mode chooser with compact segmented toggle
  - removed verbose mode-description copy from the selection surface
  - preserved switching behavior and keyboard/screen-reader semantics

### v2.31 (2026-02-27)
- Wizard-mode compact placement update:
  - removed the top header mode-selection panel
  - added a compact switch-style Basic/Advanced toggle in the step toolbar
  - kept mode switching one-click with the same compatibility behavior

### v2.32 (2026-02-27)
- Wizard-mode native Tailwind control update:
  - replaced custom switch button semantics with a native checkbox-based toggle
  - styled switch states via Tailwind `peer` classes for a lighter, more standard implementation

### v2.33 (2026-02-27)
- Basic-result header alignment update:
  - moved the `Competitiveness tier` chip to the same row as the Basic outcome title

### v2.34 (2026-02-27)
- Top-section removal and glossary relocation:
  - removed the standalone top assessment-intro section
  - moved `Need help with terms?` into the wizard card for contextual access

### v2.35 (2026-02-27)
- Compact title restoration:
  - reintroduced a concise in-card wizard title after removing the previous top intro section

### v2.36 (2026-02-27)
- Automatic result refresh and toast feedback:
  - removed the manual result refresh control
  - added debounced automatic result recalculation after input changes
  - added native toast feedback confirming final result update after auto-refresh

### v2.37 (2026-03-08)
- Provincial likelihood signals v1:
  - added province preferences (up to 3) and remote/rural willingness inputs in Step 4 for Basic and Advanced modes
  - introduced deterministic provincial signal output in API/result contracts (`provincial_v1_2026_03_08`)
  - rendered province-level signal cards with educational reasoning on wizard result and saved profile detail surfaces
  - added remote/rural filtering behavior for regional-focused provinces
  - instrumented provincial-signal analytics events for view, preference selection, and card expansion

### v2.38 (2026-03-11)
- Provincial step separation and visibility control:
  - split provincial inputs into a dedicated wizard step for both Basic and Advanced modes
  - added `interestedInProvincialPrograms` toggle (default on) to explicitly include/exclude provincial signals
  - when toggle is off, province selection controls are hidden and provincial signal cards are hidden from result surfaces

## QA Notes
- `npm run lint`: passed.
- `npm run build`: fails in sandbox because external Google Fonts (`Geist`, `Geist Mono`) cannot be fetched; unrelated to wizard logic changes.
