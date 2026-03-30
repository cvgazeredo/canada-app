import type { Metadata } from "next";
import { Suspense } from "react";

import { CrsSimulator } from "@/components/crs-simulator";

export const metadata: Metadata = {
  title: "Canada App | Free CRS Estimator",
  description:
    "Use the free educational CRS estimator, compare outcomes, and save profiles for optional detailed analysis later.",
};

function EstimatePageFallback() {
  return (
    <main className="min-h-screen px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl rounded-2xl border border-zinc-200 bg-white/90 p-10 text-center shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
          Canada App
        </p>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-950">Loading free estimator</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Preparing your educational CRS estimate workspace.
        </p>
      </div>
    </main>
  );
}

export default function EstimatePage() {
  return (
    <Suspense fallback={<EstimatePageFallback />}>
      <CrsSimulator />
    </Suspense>
  );
}
