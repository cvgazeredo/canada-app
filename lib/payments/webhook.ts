import { createHmac, timingSafeEqual } from "node:crypto";

import { DETAILED_ANALYSIS_FEATURE_KEY } from "@/lib/payments/checkout";

export type StripeWebhookConfig =
  | {
      ok: true;
      stripeSecretKey: string;
      webhookSigningSecret: string;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

type StripeEvent = {
  id: string;
  type: string;
  created: number;
  data: {
    object: Record<string, unknown>;
  };
};

export type ConfirmedDetailedAnalysisCheckoutSession = {
  stripeEventId: string;
  stripeEventType: string;
  featureKey: string;
  userId: string;
  profileId: string;
  profileSnapshotHash: string;
  stripeCheckoutSessionId: string;
  stripePaymentIntentId: string | null;
  amountTotal: number;
  currency: string;
  paidAt: Date;
};

export type CheckoutExtractionResult =
  | {
      ok: true;
      session: ConfirmedDetailedAnalysisCheckoutSession;
    }
  | {
      ok: false;
      reason: "ignored" | "invalid_payload";
      detail: string;
    };

function parseBooleanEnv(value: string | undefined): boolean {
  return value === "true";
}

export function getStripeWebhookConfig(): StripeWebhookConfig {
  if (!parseBooleanEnv(process.env.CANADA_APP_ENABLE_DETAILED_ANALYSIS_CHECKOUT)) {
    return {
      ok: false,
      status: 503,
      error: "Detailed analysis checkout is not enabled.",
    };
  }

  const stripeSecretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeSecretKey) {
    return {
      ok: false,
      status: 500,
      error: "Missing Stripe secret key configuration.",
    };
  }

  if (!stripeSecretKey.startsWith("sk_test_") && !stripeSecretKey.startsWith("sk_live_")) {
    return {
      ok: false,
      status: 500,
      error: "Invalid Stripe secret key format.",
    };
  }

  if (stripeSecretKey.startsWith("sk_live_") && !parseBooleanEnv(process.env.CANADA_APP_ALLOW_LIVE_CHECKOUT)) {
    return {
      ok: false,
      status: 503,
      error: "Live checkout is disabled for this environment.",
    };
  }

  const webhookSigningSecret = process.env.CANADA_APP_STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSigningSecret) {
    return {
      ok: false,
      status: 500,
      error: "Missing Stripe webhook signing secret configuration.",
    };
  }

  if (!webhookSigningSecret.startsWith("whsec_")) {
    return {
      ok: false,
      status: 500,
      error: "Invalid Stripe webhook signing secret format.",
    };
  }

  return {
    ok: true,
    stripeSecretKey,
    webhookSigningSecret,
  };
}

function parseStripeSignatureHeader(value: string): { timestamp: string; signatures: string[] } | null {
  const parts = value
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  let timestamp: string | null = null;
  const signatures: string[] = [];

  for (const part of parts) {
    const [key, ...rest] = part.split("=");
    if (!key || rest.length === 0) {
      continue;
    }

    const parsedValue = rest.join("=").trim();
    if (key === "t" && parsedValue.length > 0) {
      timestamp = parsedValue;
      continue;
    }

    if (key === "v1" && parsedValue.length > 0) {
      signatures.push(parsedValue);
    }
  }

  if (!timestamp || signatures.length === 0) {
    return null;
  }

  return {
    timestamp,
    signatures,
  };
}

function timingSafeHexEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left, "hex");
  const rightBuffer = Buffer.from(right, "hex");
  if (leftBuffer.length === 0 || rightBuffer.length === 0 || leftBuffer.length !== rightBuffer.length) {
    return false;
  }
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  signingSecret: string,
  toleranceSeconds = 300,
): boolean {
  const parsed = parseStripeSignatureHeader(signatureHeader);
  if (!parsed) {
    return false;
  }

  const timestampAsNumber = Number.parseInt(parsed.timestamp, 10);
  if (!Number.isFinite(timestampAsNumber)) {
    return false;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - timestampAsNumber) > toleranceSeconds) {
    return false;
  }

  const signedPayload = `${parsed.timestamp}.${rawBody}`;
  const expectedSignature = createHmac("sha256", signingSecret).update(signedPayload).digest("hex");

  return parsed.signatures.some((signature) => timingSafeHexEqual(signature, expectedSignature));
}

export function parseStripeEvent(rawBody: string): StripeEvent | null {
  const parsed = JSON.parse(rawBody) as Record<string, unknown>;

  const id = typeof parsed.id === "string" ? parsed.id : null;
  const type = typeof parsed.type === "string" ? parsed.type : null;
  const created =
    typeof parsed.created === "number" && Number.isFinite(parsed.created)
      ? parsed.created
      : null;

  const data = parsed.data;
  if (!id || !type || created === null || typeof data !== "object" || data === null) {
    return null;
  }

  const object = (data as Record<string, unknown>).object;
  if (typeof object !== "object" || object === null) {
    return null;
  }

  return {
    id,
    type,
    created,
    data: {
      object: object as Record<string, unknown>,
    },
  };
}

function extractString(input: unknown): string | null {
  return typeof input === "string" && input.trim().length > 0 ? input.trim() : null;
}

function extractPaymentIntentId(input: unknown): string | null {
  if (typeof input === "string" && input.trim().length > 0) {
    return input.trim();
  }

  if (typeof input === "object" && input !== null) {
    const fromObject = (input as Record<string, unknown>).id;
    if (typeof fromObject === "string" && fromObject.trim().length > 0) {
      return fromObject.trim();
    }
  }

  return null;
}

export function extractConfirmedDetailedAnalysisCheckoutSession(event: StripeEvent): CheckoutExtractionResult {
  if (event.type !== "checkout.session.completed") {
    return {
      ok: false,
      reason: "ignored",
      detail: "event_type_not_supported",
    };
  }

  const session = event.data.object;
  const sessionId = extractString(session.id);
  if (!sessionId) {
    return {
      ok: false,
      reason: "invalid_payload",
      detail: "missing_session_id",
    };
  }

  const paymentStatus = extractString(session.payment_status);
  if (paymentStatus !== "paid") {
    return {
      ok: false,
      reason: "ignored",
      detail: "session_not_paid",
    };
  }

  const metadataRaw = session.metadata;
  if (typeof metadataRaw !== "object" || metadataRaw === null) {
    return {
      ok: false,
      reason: "invalid_payload",
      detail: "missing_metadata",
    };
  }

  const metadata = metadataRaw as Record<string, unknown>;
  const featureKey = extractString(metadata.featureKey);
  if (featureKey !== DETAILED_ANALYSIS_FEATURE_KEY) {
    return {
      ok: false,
      reason: "ignored",
      detail: "feature_not_supported",
    };
  }

  const userId = extractString(metadata.userId);
  const profileId = extractString(metadata.profileId);
  const profileSnapshotHash = extractString(metadata.profileSnapshotHash);
  if (!userId || !profileId || !profileSnapshotHash) {
    return {
      ok: false,
      reason: "invalid_payload",
      detail: "missing_profile_metadata",
    };
  }

  const amountTotal = session.amount_total;
  if (typeof amountTotal !== "number" || !Number.isInteger(amountTotal) || amountTotal < 0) {
    return {
      ok: false,
      reason: "invalid_payload",
      detail: "invalid_amount_total",
    };
  }

  const currency = extractString(session.currency);
  if (!currency) {
    return {
      ok: false,
      reason: "invalid_payload",
      detail: "missing_currency",
    };
  }

  return {
    ok: true,
    session: {
      stripeEventId: event.id,
      stripeEventType: event.type,
      featureKey,
      userId,
      profileId,
      profileSnapshotHash,
      stripeCheckoutSessionId: sessionId,
      stripePaymentIntentId: extractPaymentIntentId(session.payment_intent),
      amountTotal,
      currency: currency.toLowerCase(),
      paidAt: new Date(event.created * 1000),
    },
  };
}
