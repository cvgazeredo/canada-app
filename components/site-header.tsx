"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useMemo } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navItems = [
  {
    href: "/",
    label: "Home",
    matches: (currentPath: string) => currentPath === "/",
  },
  {
    href: "/estimate",
    label: "Free Estimator",
    matches: (currentPath: string) => currentPath === "/estimate",
  },
  {
    href: "/saved-profiles",
    label: "Saved Profiles",
    matches: (currentPath: string) => currentPath.startsWith("/saved-profiles"),
  },
];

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

export function SiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();

  const redirectTo = useMemo(() => {
    const query = searchParams.toString();
    return `${pathname}${query ? `?${query}` : ""}`;
  }, [pathname, searchParams]);
  const isLoading = status === "loading";
  const sessionUser = session?.user ?? null;

  async function onSignOut() {
    await signOut({ redirect: false });
    trackEvent("header_signout_clicked", { from: pathname });
    router.push("/");
    router.refresh();
  }

  const loginHref = `/login?redirectTo=${encodeURIComponent(redirectTo)}`;
  const signupHref = `/signup?redirectTo=${encodeURIComponent(redirectTo)}`;

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-5">
          <Link href="/" className="text-sm font-semibold tracking-tight text-zinc-900">
            Canada App
          </Link>
          <nav className="hidden items-center gap-2 text-sm text-zinc-600 sm:flex">
            {navItems.map((item) => {
              const isActive = item.matches(pathname);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-full px-3 py-2 transition",
                    isActive
                      ? "bg-red-50 text-red-900"
                      : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {isLoading ? (
            <span className="text-xs text-zinc-500">Checking session...</span>
          ) : sessionUser ? (
            <>
              <span className="hidden text-xs text-zinc-600 sm:inline">
                {sessionUser.email}
              </span>
              <Button type="button" onClick={onSignOut} variant="outline" size="sm">
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link
                href={loginHref}
                onClick={() => trackEvent("header_signin_clicked", { from: pathname })}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Sign in
              </Link>
              <Link
                href={signupHref}
                onClick={() => trackEvent("header_signup_clicked", { from: pathname })}
                className={buttonVariants({ size: "sm", className: "font-semibold" })}
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
