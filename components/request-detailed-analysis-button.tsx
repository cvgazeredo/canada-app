"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type PaymentStatus = "not_paid" | "confirmed";

type RequestDetailedAnalysisButtonProps = {
  profileId: string;
  variant?: "card" | "inline";
  assessmentMode?: "basic" | "advanced";
  detailedAnalysisPaymentStatus?: PaymentStatus;
  detailedAnalysisPaymentConfirmedAt?: string | null;
};

type CheckoutApiResponse =
  | {
      ok: true;
      checkoutSessionId: string;
      checkoutUrl: string;
    }
  | {
      ok: false;
      error?: string;
    };

type ProfileDetailApiResponse =
  | {
      ok: true;
      profile: {
        detailedAnalysisPaymentStatus?: unknown;
        detailedAnalysisPaymentConfirmedAt?: unknown;
      };
    }
  | {
      ok: false;
      error?: string;
    };

function trackEvent(name: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent("canadaapp.analytics", {
      detail: {
        event: name,
        properties: properties ?? {},
        timestamp: Date.now(),
      },
    }),
  );
}

function buildIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function normalizePaymentStatus(value: unknown): PaymentStatus {
  return value === "confirmed" ? "confirmed" : "not_paid";
}

function normalizeConfirmedAt(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function formatConfirmedDate(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toLocaleString();
}

export default function RequestDetailedAnalysisButton({
  profileId,
  variant = "card",
  assessmentMode = "advanced",
  detailedAnalysisPaymentStatus = "not_paid",
  detailedAnalysisPaymentConfirmedAt = null,
}: RequestDetailedAnalysisButtonProps) {
  const searchParams = useSearchParams();
  const checkoutStatus = searchParams.get("checkout");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(detailedAnalysisPaymentStatus);
  const [paymentConfirmedAt, setPaymentConfirmedAt] = useState<string | null>(
    detailedAnalysisPaymentConfirmedAt,
  );
  const [isCheckingPaymentConfirmation, setIsCheckingPaymentConfirmation] = useState(false);

  useEffect(() => {
    setPaymentStatus(detailedAnalysisPaymentStatus);
    setPaymentConfirmedAt(detailedAnalysisPaymentConfirmedAt);
  }, [detailedAnalysisPaymentConfirmedAt, detailedAnalysisPaymentStatus]);

  const refreshPaymentStatus = useCallback(async (): Promise<boolean> => {
    setIsCheckingPaymentConfirmation(true);

    try {
      const response = await fetch(`/api/profiles/${encodeURIComponent(profileId)}`, {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        return false;
      }

      const data = (await response.json()) as ProfileDetailApiResponse;
      if (!data.ok) {
        return false;
      }

      const nextStatus = normalizePaymentStatus(data.profile.detailedAnalysisPaymentStatus);
      const nextConfirmedAt = normalizeConfirmedAt(data.profile.detailedAnalysisPaymentConfirmedAt);

      if (nextStatus === "confirmed" && paymentStatus !== "confirmed") {
        trackEvent("detailed_analysis_payment_confirmed_seen", { profileId });
      }

      setPaymentStatus(nextStatus);
      setPaymentConfirmedAt(nextConfirmedAt);
      return nextStatus === "confirmed";
    } catch {
      return false;
    } finally {
      setIsCheckingPaymentConfirmation(false);
    }
  }, [paymentStatus, profileId]);

  useEffect(() => {
    if (checkoutStatus !== "success" || paymentStatus === "confirmed") {
      return;
    }

    let canceled = false;
    let attempts = 0;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const poll = async () => {
      if (canceled) {
        return;
      }

      attempts += 1;
      const confirmed = await refreshPaymentStatus();
      if (canceled || confirmed || attempts >= 8) {
        return;
      }

      timeoutId = setTimeout(() => {
        void poll();
      }, 2500);
    };

    void poll();

    return () => {
      canceled = true;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [checkoutStatus, paymentStatus, refreshPaymentStatus]);

  const isPaymentConfirmed = paymentStatus === "confirmed";
  const isCheckoutConfirmationPending = checkoutStatus === "success" && !isPaymentConfirmed;
  const formattedConfirmedAt = formatConfirmedDate(paymentConfirmedAt);

  async function onRequestDetailedAnalysis() {
    if (isLoading || isPaymentConfirmed || isCheckoutConfirmationPending) {
      return;
    }

    setErrorMessage("");
    setIsLoading(true);
    trackEvent("detailed_analysis_checkout_clicked", { profileId });

    try {
      const response = await fetch("/api/payments/checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          profileId,
          idempotencyKey: buildIdempotencyKey(),
        }),
      });

      const data = (await response.json()) as CheckoutApiResponse;
      if (!response.ok || !data.ok) {
        const error =
          "error" in data && typeof data.error === "string"
            ? data.error
            : "Unable to start checkout right now.";
        setErrorMessage(error);
        trackEvent("detailed_analysis_checkout_session_failed", {
          profileId,
          reason: "api_error",
          statusCode: response.status,
        });
        return;
      }

      trackEvent("detailed_analysis_checkout_session_created", {
        profileId,
        checkoutSessionId: data.checkoutSessionId,
      });

      window.location.assign(data.checkoutUrl);
    } catch {
      setErrorMessage("Network error. Please try again.");
      trackEvent("detailed_analysis_checkout_session_failed", {
        profileId,
        reason: "network_error",
      });
    } finally {
      setIsLoading(false);
    }
  }

  if (variant === "inline") {
    if (isPaymentConfirmed) {
      return (
        <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800">
          Confirmed
        </Badge>
      );
    }

    return (
      <div className="flex flex-col items-start gap-1">
        <Button
          type="button"
          onClick={onRequestDetailedAnalysis}
          disabled={isLoading || isCheckoutConfirmationPending}
          variant="outline"
          size="sm"
          className="border-red-300 text-red-900 hover:bg-red-50"
        >
          {isLoading
            ? "Opening checkout..."
            : isCheckoutConfirmationPending
              ? "Confirming payment..."
              : "Request Likelihood Analysis"}
        </Button>
        {errorMessage ? (
          <Alert variant="destructive" className="max-w-64 px-2.5 py-2 text-xs">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}
      </div>
    );
  }

  return (
    <Card className={`mt-6 ${isPaymentConfirmed ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className={`text-base ${isPaymentConfirmed ? "text-emerald-900" : "text-red-900"}`}>
            Likelihood Analysis
          </CardTitle>
          <Badge
            variant="outline"
            className={isPaymentConfirmed ? "border-emerald-300 text-emerald-800" : "border-red-300 text-red-800"}
          >
            {isPaymentConfirmed ? "Purchased" : "Optional"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <p className={`text-sm ${isPaymentConfirmed ? "text-emerald-800" : "text-red-800"}`}>
          {isPaymentConfirmed
            ? "Purchase confirmed for this profile."
            : assessmentMode === "basic"
              ? "Get a deeper profile review with practical next steps and personalized guidance."
              : "Get deeper profile-specific guidance and structured next-step insights."}
        </p>
        <p className={`mt-1 text-xs ${isPaymentConfirmed ? "text-emerald-700" : "text-red-700"}`}>
          Your free estimate remains fully available.
        </p>

        {isPaymentConfirmed ? (
          <div className="mt-3 rounded-lg border border-emerald-200 bg-white px-3 py-2">
            <p className="text-sm font-medium text-emerald-900">Payment status: Confirmed</p>
            <p className="mt-0.5 text-xs text-emerald-800">
              {formattedConfirmedAt ? `Confirmed on ${formattedConfirmedAt}.` : "Confirmation recorded."}
            </p>
            <p className="mt-0.5 text-xs text-zinc-700">
              Email status: Pending (email delivery is not active in this slice)
            </p>
          </div>
        ) : null}

        {isCheckoutConfirmationPending ? (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
            <p className="text-sm font-medium text-amber-900">Checkout completed. Confirming payment.</p>
            <p className="mt-0.5 text-xs text-amber-800">This can take a few seconds.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2 border-amber-300 text-amber-900 hover:bg-amber-100"
              onClick={() => {
                void refreshPaymentStatus();
              }}
              disabled={isCheckingPaymentConfirmation}
            >
              {isCheckingPaymentConfirmation ? "Checking..." : "Refresh status"}
            </Button>
          </div>
        ) : null}

        {checkoutStatus === "cancel" ? (
          <Alert className="mt-3 bg-white">
            <AlertDescription>Checkout was canceled. You can try again when ready.</AlertDescription>
          </Alert>
        ) : null}

        {isLoading ? (
          <Alert className="mt-3 bg-white">
            <AlertDescription>Opening secure checkout...</AlertDescription>
          </Alert>
        ) : null}

        {errorMessage ? (
          <Alert variant="destructive" className="mt-3 bg-white">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <Button
          type="button"
          onClick={onRequestDetailedAnalysis}
          disabled={isLoading || isPaymentConfirmed || isCheckoutConfirmationPending}
          className="mt-4 w-full sm:w-auto"
        >
          {isLoading
            ? "Redirecting to checkout..."
            : isCheckoutConfirmationPending
              ? "Confirming payment..."
              : isPaymentConfirmed
                ? "Payment confirmed"
                : "Request Detailed Likelihood Analysis"}
        </Button>
      </CardContent>
    </Card>
  );
}
