# Feature Record: Profile Detailed Analysis Checkout Initiation

## Status
- Current version: 1.2
- Completed: yes
- Last updated: 2026-03-13
- Owner skill chain: canadaapp-orchestrator -> canadaapp-database-modeler-prisma-architect -> canadaapp-nextjs-fullstack-architect -> canadaapp-shadcn-saas-ux-architect -> canadaapp-saas-analytics-strategist

## Current Shipped Scope (v1.2)
- Added per-profile paid CTA on saved profile detail page:
  - `Request Detailed Likelihood Analysis` button on `/saved-profiles/:profileId`
  - educational and non-legal-advice positioning copy
  - loading, API error, and checkout-return status states (`success`/`cancel`)
- Added authenticated checkout-session initialization API:
  - `POST /api/payments/checkout-session`
  - requires valid authenticated session and existing user record
  - requires profile ownership (`profileId` must belong to session user)
  - rejects malformed payloads and malformed idempotency keys
- Added Stripe Checkout Session creation flow:
  - server-side call to Stripe Checkout Sessions API
  - profile-scoped metadata linkage on checkout + payment intent metadata:
    - `userId`
    - `profileId`
    - `profileLabel`
    - `profileSnapshotHash`
    - `featureKey = detailed_likelihood_analysis`
  - deterministic return URLs tied to the selected profile detail route
- Added test/live safety gates:
  - checkout session route requires `CANADA_APP_ENABLE_DETAILED_ANALYSIS_CHECKOUT=true`
  - live secret keys are blocked unless `CANADA_APP_ALLOW_LIVE_CHECKOUT=true`
- Added checkout-start analytics events:
  - `detailed_analysis_checkout_clicked`
  - `detailed_analysis_checkout_session_created`
  - `detailed_analysis_checkout_session_failed`
- Added server-side structured failure log event:
  - `checkout_session_create_failed`
- Added Stripe webhook confirmation handling:
  - `POST /api/payments/stripe-webhook`
  - Stripe-signature verification with webhook signing secret
  - handles `checkout.session.completed` for `featureKey = detailed_likelihood_analysis`
  - enforces paid-session-only processing (`payment_status = paid`)
- Added payment persistence and audit-trail entity:
  - `DetailedAnalysisPayment` table with linkage and audit fields:
    - `userId`
    - `profileId`
    - `profileSnapshotHash`
    - `stripeEventId`
    - `stripeCheckoutSessionId`
    - `stripePaymentIntentId` (optional)
    - `amountTotal`
    - `currency`
    - `paidAt`
  - replay-safe idempotency constraints on:
    - `stripeEventId`
    - `stripeCheckoutSessionId`
- Added profile-level payment status surfacing:
  - profile list/detail data now includes:
    - `detailedAnalysisPaymentStatus` (`not_paid` / `confirmed`)
    - `detailedAnalysisPaymentConfirmedAt`
  - saved-profile CTA shows `Payment confirmed` state and blocks duplicate checkout clicks for already-confirmed profiles in this slice
- Added server-side payment analytics/log events:
  - `detailed_analysis_payment_confirmed` (once per unique payment record)
  - `detailed_analysis_payment_confirmation_replayed` (event/session replay visibility)
- Improved post-purchase CTA UX states on saved-profile surfaces:
  - explicit split between `checkout completed` (pending confirmation) and `payment confirmed`
  - automatic short polling after checkout return (`checkout=success`) to refresh payment-confirmation status
  - manual `Refresh payment status` action when confirmation is delayed
  - stronger success panel with confirmation timestamp, payment/email status chips, and trust-first messaging
  - duplicate checkout clicks blocked while confirmation is pending and after payment is confirmed

## Explicit Exclusions
- No deterministic paid detailed report generation.
- No post-payment email delivery.
- No paid report retrieval/access surface.
- No detailed-analysis content persistence entity in this slice.
- No Stripe dispute/refund synchronization handling in this slice.

## References / Linkage IDs
- Feature key: `detailed_likelihood_analysis`
- Stable linkage IDs in checkout metadata:
  - `userId`
  - `profileId`
  - `profileSnapshotHash`
- Environment controls:
  - `CANADA_APP_ENABLE_DETAILED_ANALYSIS_CHECKOUT`
  - `CANADA_APP_ALLOW_LIVE_CHECKOUT`
  - `STRIPE_SECRET_KEY`
  - `CANADA_APP_STRIPE_WEBHOOK_SECRET`
  - `CANADA_APP_STRIPE_PRICE_ID`
  - `CANADA_APP_BASE_URL` (optional override)
- Primary implementation files:
  - `app/api/payments/checkout-session/route.ts`
  - `app/api/payments/stripe-webhook/route.ts`
  - `lib/payments/checkout.ts`
  - `lib/payments/webhook.ts`
  - `lib/data/store.ts`
  - `components/request-detailed-analysis-button.tsx`
  - `app/saved-profiles/[profileId]/page.tsx`
  - `app/saved-profiles/page.tsx`
  - `prisma/schema.prisma`
  - `prisma/migrations/20260312120000_detailed_analysis_payment_webhook/migration.sql`

## QA Notes
- `POST /api/payments/checkout-session` returns:
  - `401` when not authenticated or session user no longer exists
  - `400` for invalid JSON, invalid `profileId`, or invalid `idempotencyKey`
  - `404` for non-owned/non-existent profile
  - `503` when checkout feature gate is off or live key is blocked
  - `201` with `checkoutSessionId` + `checkoutUrl` on success
- Idempotency strategy:
  - client sends per-click request idempotency key
  - server hashes (`userId`, `profileId`, request key) into Stripe idempotency header
- Build/test note:
  - prisma client regenerated after schema update
  - `POST /api/payments/stripe-webhook` behavior:
    - `400` on missing/invalid Stripe signature
    - `200` ignored for unsupported event types or unsupported/non-paid sessions
    - idempotent replays do not create duplicate payment records
  - saved profile list/detail show confirmed-payment state from persisted payment records
  - post-checkout pending/confirmed UX states validated in `components/request-detailed-analysis-button.tsx`
  - lint passes
  - production build is blocked in sandbox due external Google Fonts fetch restriction

## Version History

### v1.2 (2026-03-13)
- Improved purchase-complete UX flow for Detailed Likelihood Analysis:
  - added clearer pending vs confirmed payment states
  - added auto-refresh and manual-refresh payment status checks after checkout return
  - strengthened confirmation messaging with timestamp and explicit next-step clarity
  - prevented duplicate checkout actions during payment-confirmation window

### v1.1 (2026-03-12)
- Added payment-confirmation and persistence slice for Detailed Likelihood Analysis:
  - secure Stripe webhook endpoint with signature verification
  - idempotent payment persistence and audit fields
  - replay-safe event/session deduplication strategy
  - persisted payment status surfaced on saved profile list/detail CTA states
  - server-side payment confirmation/replay log events

### v1.0 (2026-02-26)
- Initial checkout-initiation slice for Detailed Likelihood Analysis:
  - per-profile CTA
  - secure checkout-session API with ownership checks
  - Stripe session creation + metadata linkage
  - test/live safety gating
  - checkout-start analytics instrumentation
