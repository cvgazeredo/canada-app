"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { FormEvent, Suspense, useMemo, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = useMemo(
    () => isSafeRedirectPath(searchParams.get("redirectTo")),
    [searchParams],
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);
    trackEvent("signin_started", { redirectTo });

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl: redirectTo,
      });

      if (!result || result.error) {
        setErrorMessage("Invalid email or password.");
        trackEvent("signin_failed", {
          status: result?.status ?? 401,
        });
        return;
      }

      trackEvent("signin_succeeded");
      router.replace(result.url ?? redirectTo);
      router.refresh();
    } catch {
      setErrorMessage("Network error. Please try again.");
      trackEvent("signin_failed", { reason: "network_error" });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 sm:px-6">
      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
            Canada App
          </p>
          <CardTitle>Sign In</CardTitle>
          <CardDescription>
            Sign in to save CRS profiles. Canada App provides educational estimates only and does
            not provide legal advice.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>

            {errorMessage && (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <p className="mt-4 text-sm text-zinc-600">
            No account yet?{" "}
            <Link
              className="font-medium text-zinc-800 underline-offset-2 hover:underline"
              href={`/signup?redirectTo=${encodeURIComponent(redirectTo)}`}
            >
              Create one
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

function LoginPageFallback() {
  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 sm:px-6">
      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
            Canada App
          </p>
          <CardTitle>Loading sign in</CardTitle>
          <CardDescription>Preparing your account access form.</CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginPageContent />
    </Suspense>
  );
}
