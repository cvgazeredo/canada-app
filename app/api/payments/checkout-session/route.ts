import { createHash, randomUUID } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { findUserById, getProfileByIdForUser } from "@/lib/data/store";
import { createStripeCheckoutSession, getCheckoutConfig } from "@/lib/payments/checkout";

type CreateCheckoutPayload = {
  profileId?: unknown;
  idempotencyKey?: unknown;
};

function sanitizeProfileId(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 120) {
    return null;
  }
  return trimmed;
}

function sanitizeIdempotencyKey(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (!/^[A-Za-z0-9_-]{8,120}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function buildStripeIdempotencyKey(userId: string, profileId: string, requestKey: string): string {
  const digest = createHash("sha256")
    .update(userId)
    .update("|")
    .update(profileId)
    .update("|")
    .update(requestKey)
    .digest("hex");
  return `ca_checkout_${digest}`;
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json(
      {
        ok: false,
        error: "Authentication required.",
      },
      { status: 401 },
    );
  }

  const user = await findUserById(userId);
  if (!user) {
    return NextResponse.json(
      {
        ok: false,
        error: "Authentication required.",
      },
      { status: 401 },
    );
  }

  let body: CreateCheckoutPayload;
  try {
    body = (await request.json()) as CreateCheckoutPayload;
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid JSON payload.",
      },
      { status: 400 },
    );
  }

  const profileId = sanitizeProfileId(body.profileId);
  if (!profileId) {
    return NextResponse.json(
      {
        ok: false,
        error: "A valid profile ID is required.",
      },
      { status: 400 },
    );
  }

  const profile = await getProfileByIdForUser(profileId, userId);
  if (!profile) {
    return NextResponse.json(
      {
        ok: false,
        error: "Profile not found.",
      },
      { status: 404 },
    );
  }

  const config = getCheckoutConfig(request.nextUrl.origin);
  if (!config.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: config.error,
      },
      { status: config.status },
    );
  }

  const rawRequestKey = body.idempotencyKey;
  const sanitizedRequestKey =
    rawRequestKey === undefined ? randomUUID() : sanitizeIdempotencyKey(rawRequestKey);
  if (!sanitizedRequestKey) {
    return NextResponse.json(
      {
        ok: false,
        error: "A valid idempotency key is required.",
      },
      { status: 400 },
    );
  }

  const stripeResult = await createStripeCheckoutSession({
    stripeSecretKey: config.stripeSecretKey,
    stripePriceId: config.stripePriceId,
    appBaseUrl: config.appBaseUrl,
    userId,
    profileId: profile.id,
    profileLabel: profile.label,
    profileSnapshotHash: profile.snapshotHash,
    idempotencyKey: buildStripeIdempotencyKey(userId, profile.id, sanitizedRequestKey),
  });

  if (!stripeResult.ok) {
    console.error("checkout_session_create_failed", {
      userId,
      profileId: profile.id,
      status: stripeResult.status,
      error: stripeResult.error,
    });

    const status =
      stripeResult.status >= 400 && stripeResult.status < 500 ? stripeResult.status : 502;

    return NextResponse.json(
      {
        ok: false,
        error: "Unable to start checkout. Please try again.",
      },
      { status },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      checkoutSessionId: stripeResult.checkoutSessionId,
      checkoutUrl: stripeResult.checkoutUrl,
    },
    { status: 201 },
  );
}
