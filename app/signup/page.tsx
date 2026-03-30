"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { FormEvent, Suspense, useActionState, useEffect, useMemo, useRef, useState } from "react";

import { signupAction } from "@/app/signup/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type SignupActionState = {
  ok: boolean;
  email: string;
  redirectTo: string;
  error: string;
  status: number | null;
};

const INITIAL_SIGNUP_ACTION_STATE: SignupActionState = {
  ok: false,
  email: "",
  redirectTo: "/",
  error: "",
  status: null,
};

function isSafeRedirectPath(input: string | null): string {
  if (!input) {
    return "/";
  }
  if (!input.startsWith("/")) {
    return "/";
  }
  if (input.startsWith("//")) {
    return "/";
  }
  return input;
}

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

function SignupPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = useMemo(
    () => isSafeRedirectPath(searchParams.get("redirectTo")),
    [searchParams],
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [runtimeError, setRuntimeError] = useState("");
  const [actionState, formAction, isActionPending] = useActionState(
    signupAction,
    INITIAL_SIGNUP_ACTION_STATE,
  );
  const submitPasswordRef = useRef("");
  const hasTrackedResultRef = useRef(false);
  const hasHandledSuccessRef = useRef(false);
  const isSubmitting = isActionPending || isSigningIn;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    submitPasswordRef.current = typeof formData.get("password") === "string"
      ? (formData.get("password") as string)
      : "";
    setRuntimeError("");
    hasTrackedResultRef.current = false;
    hasHandledSuccessRef.current = false;
    trackEvent("signup_started", { redirectTo });
  }

  useEffect(() => {
    if (hasTrackedResultRef.current) {
      return;
    }

    if (!actionState.ok && actionState.error && actionState.status) {
      trackEvent("signup_failed", { status: actionState.status });
      hasTrackedResultRef.current = true;
      return;
    }

    if (actionState.ok) {
      hasTrackedResultRef.current = true;
    }
  }, [actionState]);

  useEffect(() => {
    if (!actionState.ok || hasHandledSuccessRef.current) {
      return;
    }

    hasHandledSuccessRef.current = true;

    async function completeSignIn() {
      setIsSigningIn(true);
      try {
        const signInResult = await signIn("credentials", {
          email: actionState.email,
          password: submitPasswordRef.current,
          redirect: false,
          callbackUrl: actionState.redirectTo,
        });

        if (!signInResult || signInResult.error) {
          setRuntimeError("Account created. Please sign in to continue.");
          trackEvent("signup_failed", {
            reason: "signin_after_signup_failed",
            status: signInResult?.status ?? 401,
          });
          return;
        }

        trackEvent("signup_succeeded");
        router.replace(signInResult.url ?? actionState.redirectTo);
        router.refresh();
      } catch {
        setRuntimeError("Network error. Please try again.");
        trackEvent("signup_failed", { reason: "network_error" });
      } finally {
        setIsSigningIn(false);
      }
    }

    void completeSignIn();
  }, [actionState, router]);

  const errorMessage = runtimeError || actionState.error;

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 sm:px-6">
      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
            Canada App
          </p>
          <CardTitle>Create Account</CardTitle>
          <CardDescription>
            Create an account to securely save profiles and request paid detailed analysis per saved
            profile. Educational use only, not legal advice.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" action={formAction} onSubmit={onSubmit}>
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                disabled={isSubmitting}
              />
              <span className="text-xs text-zinc-500">Minimum 8 characters.</span>
            </div>

            {errorMessage && (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Creating account..." : "Sign up"}
            </Button>
          </form>

          <p className="mt-4 text-sm text-zinc-600">
            Already have an account?{" "}
            <Link
              className="font-medium text-zinc-800 underline-offset-2 hover:underline"
              href={`/login?redirectTo=${encodeURIComponent(redirectTo)}`}
            >
              Sign in
            </Link>
            .
          </p>

          <div className="mt-4 flex items-center justify-between text-sm">
            <Link className="text-zinc-600 underline-offset-2 hover:underline" href="/estimate">
              Back to free estimator
            </Link>
            <Link className="text-zinc-600 underline-offset-2 hover:underline" href="/saved-profiles">
              Saved profiles
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

function SignupPageFallback() {
  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 sm:px-6">
      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
            Canada App
          </p>
          <CardTitle>Loading sign up</CardTitle>
          <CardDescription>Preparing your account creation form.</CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<SignupPageFallback />}>
      <SignupPageContent />
    </Suspense>
  );
}
