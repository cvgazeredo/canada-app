type CreateCheckoutSessionInput = {
  stripeSecretKey: string;
  stripePriceId: string;
  appBaseUrl: string;
  userId: string;
  profileId: string;
  profileLabel: string;
  profileSnapshotHash: string;
  idempotencyKey: string;
};

type StripeCheckoutResult =
  | {
      ok: true;
      checkoutSessionId: string;
      checkoutUrl: string;
    }
  | {
      ok: false;
      error: string;
      status: number;
    };

type StripeCheckoutSessionResponse = {
  id?: unknown;
  url?: unknown;
  error?: {
    message?: unknown;
  };
};

export const DETAILED_ANALYSIS_FEATURE_KEY = "detailed_likelihood_analysis";

export type CheckoutConfig =
  | {
      ok: true;
      stripeSecretKey: string;
      stripePriceId: string;
      appBaseUrl: string;
    }
  | {
      ok: false;
      error: string;
      status: number;
    };

function parseBooleanEnv(value: string | undefined): boolean {
  return value === "true";
}

function normalizeBaseUrl(value: string): string {
  return value.trim().replace(/\/+$/, "");
}

export function getCheckoutConfig(requestOrigin: string): CheckoutConfig {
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

  if (stripeSecretKey.startsWith("sk_live_") && !parseBooleanEnv(process.env.CANADA_APP_ALLOW_LIVE_CHECKOUT)) {
    return {
      ok: false,
      status: 503,
      error: "Live checkout is disabled for this environment.",
    };
  }

  if (!stripeSecretKey.startsWith("sk_test_") && !stripeSecretKey.startsWith("sk_live_")) {
    return {
      ok: false,
      status: 500,
      error: "Invalid Stripe secret key format.",
    };
  }

  const stripePriceId = process.env.CANADA_APP_STRIPE_PRICE_ID?.trim();
  if (!stripePriceId) {
    return {
      ok: false,
      status: 500,
      error: "Missing Stripe price ID configuration.",
    };
  }

  const appBaseUrl = normalizeBaseUrl(process.env.CANADA_APP_BASE_URL?.trim() || requestOrigin);
  if (!appBaseUrl.startsWith("http://") && !appBaseUrl.startsWith("https://")) {
    return {
      ok: false,
      status: 500,
      error: "Invalid app base URL configuration.",
    };
  }

  return {
    ok: true,
    stripeSecretKey,
    stripePriceId,
    appBaseUrl,
  };
}

export async function createStripeCheckoutSession(
  input: CreateCheckoutSessionInput,
): Promise<StripeCheckoutResult> {
  const encodedProfileId = encodeURIComponent(input.profileId);
  const successUrl = `${input.appBaseUrl}/saved-profiles/${encodedProfileId}?checkout=success&session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl = `${input.appBaseUrl}/saved-profiles/${encodedProfileId}?checkout=cancel`;

  const body = new URLSearchParams();
  body.set("mode", "payment");
  body.set("success_url", successUrl);
  body.set("cancel_url", cancelUrl);
  body.set("line_items[0][price]", input.stripePriceId);
  body.set("line_items[0][quantity]", "1");
  body.set("client_reference_id", input.profileId);
  body.set("metadata[userId]", input.userId);
  body.set("metadata[profileId]", input.profileId);
  body.set("metadata[profileLabel]", input.profileLabel);
  body.set("metadata[profileSnapshotHash]", input.profileSnapshotHash);
  body.set("metadata[featureKey]", DETAILED_ANALYSIS_FEATURE_KEY);
  body.set("payment_intent_data[metadata][userId]", input.userId);
  body.set("payment_intent_data[metadata][profileId]", input.profileId);
  body.set("payment_intent_data[metadata][featureKey]", DETAILED_ANALYSIS_FEATURE_KEY);

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.stripeSecretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": input.idempotencyKey,
    },
    body: body.toString(),
    cache: "no-store",
  });

  const json = (await response.json().catch(() => null)) as StripeCheckoutSessionResponse | null;

  if (!response.ok) {
    const message =
      json?.error && typeof json.error.message === "string"
        ? json.error.message
        : "Unable to initialize checkout session.";
    return {
      ok: false,
      status: response.status >= 400 && response.status < 600 ? response.status : 502,
      error: message,
    };
  }

  if (!json || typeof json.id !== "string" || typeof json.url !== "string") {
    return {
      ok: false,
      status: 502,
      error: "Stripe response was missing checkout URL.",
    };
  }

  return {
    ok: true,
    checkoutSessionId: json.id,
    checkoutUrl: json.url,
  };
}
