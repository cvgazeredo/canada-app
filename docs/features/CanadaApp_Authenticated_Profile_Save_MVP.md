# Feature Record: Authenticated Profile Save MVP

## Status
- Current version: 1.14
- Completed: yes
- Last updated: 2026-03-14
- Owner skill chain: canadaapp-orchestrator -> canadaapp-database-modeler-prisma-architect -> canadaapp-shadcn-saas-ux-architect -> canadaapp-nextjs-fullstack-architect -> canadaapp-saas-analytics-strategist

## Current Shipped Scope (v1.14)
- Added lightweight authenticated session flow for profile persistence:
  - migrated auth/session management to Auth.js (`next-auth`) with JWT session strategy
  - credential-based sign-in via Auth.js `Credentials` provider (email + password)
  - canonical Auth.js route handler: `GET|POST /api/auth/[...nextauth]`
  - signup moved to server action with secure password hashing (scrypt), followed by immediate Auth.js sign-in
- Added global authentication entry points:
  - shared top header bar visible before wizard completion
  - signed-out header state includes `Sign in` + `Sign up`
  - signed-in header state includes user email + sign-out action
- Added auth data-model hardening:
  - `User.passwordHash` field added to Prisma model and migration
  - legacy password-less user rows can be upgraded on first sign-up with same email
- Added user and saved-profile persistence with server-side ownership controls:
  - Prisma-based Postgres data model for `User` and `Profile`
  - snapshot and summary fields persisted in normalized profile rows (`resultTotal`, `competitivenessTier`, `rulesetVersion`, `snapshotHash`)
  - per-user profile listing in descending recency order
  - server-side profile creation restricted to authenticated user context
- Added idempotent profile save behavior:
  - profile create endpoint requires an idempotency key
  - duplicate requests with same key for same user return existing saved record
- Added deterministic save contract from stored data:
  - profile save endpoint validates CRS payload server-side
  - CRS result snapshot is recalculated server-side before persistence
  - saved record includes snapshot input + result metadata (`rulesetVersion`, score, tier)
- Added CRS result UX integration:
  - simplified single-action save row in result card
  - auth-aware helper text aligned to header-based auth navigation
  - save success/error messaging (with saved-profiles link on success)
  - stale-result guard requiring refresh before save
- Added account routes:
  - `/login` for sign-in
  - `/saved-profiles` for authenticated user-only profile listing
- Added profile detail read capability and hash surfacing:
  - new detail API route: `GET /api/profiles/:profileId`
  - new profile detail page: `/saved-profiles/:profileId`
  - snapshot hash shown in saved profile list and detail views
- Redesigned saved-profile detail experience from technical JSON view to result-style view screen:
  - replaced raw input/result JSON blocks with user-readable summary cards and grouped scoring tables
  - aligned detail page visual hierarchy with the wizard final-result section
  - added inferred `Basic` vs `Advanced` snapshot presentation for saved profiles:
    - Basic snapshots show first-assessment outcome framing and tier emphasis
    - Advanced snapshots show CRS score hero plus breakdown cards
  - preserved detailed scoring visibility via grouped component breakdown and interpretation section
  - moved ruleset/source/hash into a secondary technical references disclosure
  - updated detailed-analysis CTA copy by mode and added optional-purchase trust note
  - added explicit `Your responses` section so saved snapshots show captured user answers in plain language
  - added explicit question-and-answer response list (`Question and answer view`) for clearer user-response visibility
- Hardened Basic saved-profile visibility:
  - saved profile summaries now carry inferred `assessmentMode` so list/detail UI can stay mode-aware
  - Basic saved profiles no longer show numeric CRS totals in the saved-profile list
  - Basic saved-profile detail view no longer renders component-level point breakdown tables
  - Basic saved-profile response sections now avoid mapped language score exposure and keep plain-language answers
  - Basic auto-generated profile labels no longer include CRS scores for newly saved profiles
  - older Basic profiles with legacy auto-generated `CRS ...` labels are displayed with a score-free fallback label
- Added user-defined saved-profile titles:
  - result screen now includes an optional title field before save
  - blank titles still fall back to the existing auto-generated label pattern
  - title draft persists with local wizard state so it survives the sign-in redirect path
  - saved title continues through normal profile save and pre-checkout save flows
  - clicking `Save profile` now opens the title modal directly for authenticated users
  - removed the always-visible saved-title summary box from the result surface
  - modal keeps title editing secondary to the primary save action while preserving suggested-title fallback visibility
  - saved-profiles list now supports title editing per row via an ownership-checked update endpoint and lightweight modal
  - saved-profile title edit affordances now use pencil-icon actions instead of text buttons
  - saved-profile detail screen now supports the same title edit interaction as the saved-profiles list
- Added profile-save funnel events:
  - `profile_save_clicked`
  - `profile_save_succeeded`
  - `profile_save_failed`

## Explicit Exclusions
- No edit/delete profile actions.
- No saved-profile recalculation workflow.
- No Stripe checkout, payment webhook, detailed report generation, or email dispatch.
- No password reset, MFA, OAuth/social login, or account settings.

## References / Linkage IDs
- Auth route: `/api/auth/[...nextauth]`
- Session strategy: JWT (Auth.js)
- Auth env vars: `AUTH_SECRET`, optional `AUTH_TRUST_HOST`
- Prisma schema: `prisma/schema.prisma`
- Initial migration SQL: `prisma/migrations/20260225223000_profile_persistence_init/migration.sql`
- Auth migration SQL: `prisma/migrations/20260226130000_auth_password_hardening/migration.sql`
- Stable linkage fields used in saved records:
  - `userId`
  - `profile.id`
  - `idempotencyKey`
  - `snapshotHash`
- Primary implementation files:
  - `auth.ts`
  - `lib/db/prisma.ts`
  - `lib/data/store.ts`
  - `types/next-auth.d.ts`
  - `app/api/auth/[...nextauth]/route.ts`
  - `app/providers.tsx`
  - `app/signup/actions.ts`
  - `app/api/profiles/route.ts`
  - `app/api/profiles/[profileId]/route.ts`
  - `app/login/page.tsx`
  - `app/signup/page.tsx`
  - `components/site-header.tsx`
  - `app/saved-profiles/page.tsx`
  - `app/saved-profiles/[profileId]/page.tsx`
  - `components/crs-simulator.tsx`

## QA Notes
- Auth boundary:
  - unauthenticated `POST /api/profiles`, `GET /api/profiles`, and `GET /api/profiles/:profileId` return `401`
  - `/saved-profiles` redirects to login when no valid session exists
- Credential enforcement:
  - Auth.js credentials sign-in requires valid email+password
  - signup server action rejects duplicate already-passworded accounts with `409` equivalent behavior
  - plaintext password storage is not used
- Idempotency:
  - repeated save with same idempotency key returns existing profile (`created: false`)
- Deterministic snapshot:
  - save path recomputes CRS result from validated payload before persistence
  - deterministic `snapshotHash` is persisted and exposed in list/detail surfaces
- Compliance positioning:
  - save/login/saved-profiles surfaces keep educational and non-legal-advice language

## Version History

### v1.14 (2026-03-14)
- Saved-profile title edit affordance refinement:
  - replaced list-page text edit actions with pencil icon buttons and explicit pointer affordance
  - extracted a reusable profile-title editor client component so list and detail views share one modal edit flow
  - added title editing to `/saved-profiles/:profileId`

### v1.13 (2026-03-14)
- Saved-profile list title editing:
  - added `PATCH /api/profiles/:profileId` for authenticated title updates with ownership validation
  - added saved-profiles table client interaction layer so titles can be edited without leaving the list
  - added per-row `Edit` action and modal title editor in `/saved-profiles`
  - reused shared title sanitization across initial save and later rename paths

### v1.12 (2026-03-14)
- Save-triggered title modal:
  - removed the always-visible saved-profile title box from the result screen
  - changed authenticated `Save profile` so it opens the title modal directly
  - made the modal primary action perform the actual save, keeping title entry in the save path itself

### v1.11 (2026-03-14)
- Saved-profile title interaction simplification:
  - replaced the always-visible title editor with a compact summary row plus `Add title` / `Edit title` action
  - moved title editing into a lightweight modal-style overlay using existing shadcn input/button primitives already present in the repo
  - kept the suggested title visible in the modal and preserved one-click reset back to the fallback title

### v1.10 (2026-03-14)
- Saved-profile title UX refinement:
  - added explicit optional labeling and character count to the save-title control
  - added a one-click reset to the suggested default title
  - added live `Will save as` preview so fallback behavior is visible before save
  - trims extra whitespace on blur to keep saved titles cleaner

### v1.9 (2026-03-13)
- Saved-profile custom title input:
  - added optional title entry on the result screen before save
  - preserved auto-generated labels as fallback when the field is blank
  - persisted title draft in local wizard storage for post-login save continuity
  - reused the same label in direct save and save-before-checkout flows

### v1.8 (2026-03-13)
- Basic saved-profile score visibility hardening:
  - added shared Basic-vs-Advanced saved-profile inference in the data layer
  - removed numeric CRS summary display for Basic rows on `/saved-profiles`
  - removed Basic detail-page component point breakdown visibility
  - hid mapped language-score strings from Basic response summaries
  - changed Basic auto-generated save labels to score-free labels and masked legacy auto-generated labels in the UI

### v1.7 (2026-03-02)
- Auth.js migration:
  - replaced custom signed cookie session implementation with Auth.js JWT sessions
  - removed custom auth endpoints (`/api/auth/login`, `/api/auth/signup`, `/api/auth/session`, `/api/auth/logout`)
  - added canonical auth route `app/api/auth/[...nextauth]/route.ts`
  - migrated header and CRS wizard client session hydration to `useSession()` and `signOut()` from `next-auth/react`
  - migrated protected pages/routes to `await auth()` server-side guards
  - moved signup account creation to server action (`app/signup/actions.ts`) and kept immediate post-signup sign-in flow

### v1.6 (2026-02-28)
- Saved-profile response visibility update:
  - added explicit `Question and answer view` row list under `Your responses`
  - presents captured answers in direct question/answer format for easier review
  - keeps mode-differentiated response set (basic vs advanced/spouse)

### v1.5 (2026-02-28)
- Saved-profile response clarity refinement:
  - added dedicated `Your responses` section on saved profile detail page
  - expanded displayed answer set with language responses, input-evidence context, and advanced spouse responses
  - kept basic vs advanced presentation split while surfacing captured answers clearly

### v1.4 (2026-02-28)
- Saved-profile detail UX redesign:
  - replaced technical JSON-first detail page with a final-result-style viewing experience
  - added differentiated Basic vs Advanced presentation using saved-snapshot inference
  - preserved explainability through component-level details breakdown and interpretation
  - reduced technical noise by moving ruleset/source/hash into a collapsed technical references section
  - aligned paid CTA messaging with mode context and explicit optional-purchase language

### v1.3 (2026-02-26)
- Result-card auth UX simplification after global header rollout:
  - removed redundant in-card identity and auth navigation controls
  - kept one focused `Save this profile` CTA with contextual helper text
  - preserved save redirect behavior and post-save link to saved profiles

### v1.2 (2026-02-26)
- Authentication hardening and pre-wizard auth access:
  - replaced email-only sign-in with password-required login
  - added secure sign-up flow with scrypt password hashing
  - added global header auth controls so users can sign in/up before completing wizard
  - added auth-funnel events (`signup_started/succeeded/failed`, `signin_started/succeeded/failed`, header auth CTA/signout events)

### v1.1 (2026-02-25)
- Prisma/Postgres persistence migration:
  - replaced JSON-backed storage with Prisma query layer and Postgres schema/migration artifacts
  - retained existing `/api/profiles` contract while extending responses with `snapshotHash`
- Added profile detail read surface:
  - new `GET /api/profiles/:profileId` endpoint with ownership checks
  - new `/saved-profiles/:profileId` page showing deterministic snapshot hash and stored snapshots

### v1.0 (2026-02-25)
- Initial authenticated profile save release:
  - session auth, profile save/list APIs, result-page save integration, and saved profiles page
  - idempotent create semantics and server-side deterministic snapshot persistence
