import { NextRequest, NextResponse } from "next/server";

import { recordConfirmedDetailedAnalysisPayment } from "@/lib/data/store";
import {
  extractConfirmedDetailedAnalysisCheckoutSession,
  getStripeWebhookConfig,
  parseStripeEvent,
  verifyStripeWebhookSignature,
} from "@/lib/payments/webhook";

export async function POST(request: NextRequest) {
  const config = getStripeWebhookConfig();
  if (!config.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: config.error,
      },
      { status: config.status },
    );
  }

  const signatureHeader = request.headers.get("stripe-signature");
  if (!signatureHeader) {
    return NextResponse.json(
      {
        ok: false,
        error: "Missing Stripe signature header.",
      },
      { status: 400 },
    );
  }

  const rawBody = await request.text();
  const signatureIsValid = verifyStripeWebhookSignature(
    rawBody,
    signatureHeader,
    config.webhookSigningSecret,
  );

  if (!signatureIsValid) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid Stripe webhook signature.",
      },
      { status: 400 },
    );
  }

  let event;
  try {
    event = parseStripeEvent(rawBody);
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid Stripe event payload.",
      },
      { status: 400 },
    );
  }

  if (!event) {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid Stripe event payload.",
      },
      { status: 400 },
    );
  }

  const extractedCheckout = extractConfirmedDetailedAnalysisCheckoutSession(event);
  if (!extractedCheckout.ok) {
    if (extractedCheckout.reason === "invalid_payload") {
      console.error("stripe_webhook_checkout_payload_invalid", {
        eventId: event.id,
        eventType: event.type,
        detail: extractedCheckout.detail,
      });
    }

    return NextResponse.json({
      ok: true,
      received: true,
      ignored: true,
      reason: extractedCheckout.detail,
    });
  }

  let paymentRecord;
  try {
    paymentRecord = await recordConfirmedDetailedAnalysisPayment(extractedCheckout.session);
  } catch (error) {
    console.error("stripe_webhook_checkout_record_exception", {
      eventId: extractedCheckout.session.stripeEventId,
      profileId: extractedCheckout.session.profileId,
      userId: extractedCheckout.session.userId,
      error: error instanceof Error ? error.message : "unknown_error",
    });

    return NextResponse.json(
      {
        ok: false,
        error: "Webhook processing failed.",
      },
      { status: 500 },
    );
  }

  if (!paymentRecord.ok) {
    console.error("stripe_webhook_checkout_record_failed", {
      eventId: extractedCheckout.session.stripeEventId,
      profileId: extractedCheckout.session.profileId,
      userId: extractedCheckout.session.userId,
      reason: paymentRecord.reason,
    });

    return NextResponse.json({
      ok: true,
      received: true,
      ignored: true,
      reason: paymentRecord.reason,
    });
  }

  if (paymentRecord.created) {
    console.info("detailed_analysis_payment_confirmed", {
      paymentId: paymentRecord.paymentId,
      stripeEventId: extractedCheckout.session.stripeEventId,
      stripeCheckoutSessionId: extractedCheckout.session.stripeCheckoutSessionId,
      profileId: extractedCheckout.session.profileId,
      userId: extractedCheckout.session.userId,
      amountTotal: extractedCheckout.session.amountTotal,
      currency: extractedCheckout.session.currency,
    });
  } else {
    console.info("detailed_analysis_payment_confirmation_replayed", {
      paymentId: paymentRecord.paymentId,
      stripeEventId: extractedCheckout.session.stripeEventId,
      stripeCheckoutSessionId: extractedCheckout.session.stripeCheckoutSessionId,
      replayReason: paymentRecord.replayReason,
    });
  }

  return NextResponse.json({
    ok: true,
    received: true,
    created: paymentRecord.created,
  });
}
