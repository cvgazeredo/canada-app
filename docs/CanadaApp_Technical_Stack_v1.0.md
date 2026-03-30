# 🇨🇦 Canada App — Technical Stack
## Version 1.0

This document defines the **technical stack** for Canada App (MVP), aligned with:
- Next.js used for **Frontend + Backend**
- Deterministic scoring logic (no ML requirement)
- One-time paid feature via Stripe that triggers **email delivery** of a detailed analysis per saved profile

---

## 1) Application Framework

- **Web Framework:** Next.js (App Router)
  - Server-side rendering where useful for performance and SEO
  - Route Handlers for backend endpoints
  - Server Actions optional (only where it simplifies form flows)

---

## 2) UI & Styling

- **Component System:** shadcn/ui
- **Styling:** Tailwind CSS
- **Icons:** lucide-react
- **Forms:** React Hook Form + Zod resolver (recommended)

---

## 3) Validation & Types

- **Schema Validation:** Zod
  - Shared schemas for client/server validation
  - Strong input validation on all backend routes

- **TypeScript:** Strict mode enabled

---

## 4) Database & ORM

- **Database:** Postgres
- **ORM:** Prisma
  - Migrations via Prisma Migrate
  - Typed queries via Prisma Client

---

## 5) Authentication

- **Auth:** NextAuth (Auth.js)
  - Email/password or magic-link (final choice depends on UX preference)
  - Session-based auth
  - Protected routes for profile history and paid report access

---

## 6) Payments (Monetization)

- **Payments:** Stripe (one-time payments)
  - Checkout Session for purchasing “Detailed Likelihood Analysis” per profile
  - Webhooks to confirm payment server-side
  - Idempotent processing of webhook events to prevent duplicate report generation

---

## 7) Email Delivery (Paid Report)

- **Transactional Email Provider:** Resend (recommended)
  - Sends the “Detailed Likelihood Analysis” email after Stripe payment confirmation
  - Supports branded templates and reliable deliverability

(Alternative providers if needed: SendGrid, Amazon SES.)

---

## 8) Hosting & Deployment

- **Hosting:** Vercel (recommended for Next.js)
- **Database Hosting (Postgres):** Neon (recommended)  
  (Alternatives: Supabase Postgres, AWS RDS, Railway)

- **Environment Management:** Vercel environment variables
- **Secrets:** Stripe keys, email provider keys, auth secrets stored as env vars

---

## 9) File/Document Generation (Paid Analysis)

- **Report Format:** HTML email (primary)
- **Optional Add-on:** Generate a PDF attachment for the detailed analysis
  - Library option: @react-pdf/renderer (if required)
  - Keep MVP minimal: email-first, PDF optional later

---

## 10) Analytics & Tracking

- **Product Analytics:** PostHog (recommended) or Plausible
  - Track: wizard completion, save profile, CTA clicks, checkout starts, successful purchases, email opens (where supported)
- **Server-side events:** Stripe webhook events + internal audit trail

---

## 11) Observability & Error Handling

- **Error Tracking:** Sentry (recommended)
- **Logging:** Console logs + structured logging (pino) if needed
- **Uptime Monitoring:** optional (Better Uptime / UptimeRobot)

---

## 12) Testing

- **Unit/Integration:** Vitest
- **E2E:** Playwright
- **Linting:** ESLint
- **Formatting:** Prettier

---

## 13) Security Baselines (Stack-Level)

- Server-side validation for all inputs (Zod)
- Secure session handling (NextAuth)
- Stripe webhook signature verification
- Rate limiting on key endpoints (login, calculate, purchase initiation)
- No storage of sensitive documents (MVP)

---

## 14) Core Dependencies Summary

- Next.js (App Router)
- TypeScript (strict)
- shadcn/ui + Tailwind CSS + lucide-react
- Zod (+ React Hook Form recommended)
- Prisma + Postgres
- NextAuth (Auth.js)
- Stripe (one-time payment + webhook)
- Resend (transactional email)
- Sentry (errors)
- PostHog (analytics)
- Vitest + Playwright (tests)

---

**End of Document — Canada App Technical Stack v1.0**
