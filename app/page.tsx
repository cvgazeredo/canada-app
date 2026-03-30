import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileSearch, MapPinned } from "lucide-react";

import { auth } from "@/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Canada App | Start Your Canada Plan",
  description:
    "Thinking about moving to Canada? Start with a simple free estimate, save your plans, and explore next steps at your own pace.",
};

const highlights = [
  {
    icon: CheckCircle2,
    title: "Good for beginners and advanced users",
    description: "Start simply, or use it to explore and compare more detailed plans.",
  },
  {
    icon: MapPinned,
    title: "Simple planning",
    description: "Answer a few questions and save different plans to compare later.",
  },
  {
    icon: FileSearch,
    title: "Extra help later",
    description: "If you want more detail, you can request a deeper report later.",
  },
];

const steps = [
  {
    number: "1",
    title: "Start with the free estimate",
    description: "Tell us a little about yourself and get a simple educational result.",
  },
  {
    number: "2",
    title: "See where you stand",
    description: "Use your result as a starting point for your Canada plan.",
  },
  {
    number: "3",
    title: "Save your best options",
    description: "Keep your plans in one place and explore them again whenever you want.",
  },
];

export default async function Home() {
  const session = await auth();
  const secondaryHref = session?.user?.id
    ? "/saved-profiles"
    : "/signup?redirectTo=%2Festimate";
  const secondaryLabel = session?.user?.id ? "View saved plans" : "Create my account";

  return (
    <main className="pb-16">
      <section className="px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center text-center">
          <Badge className="rounded-full bg-red-700 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-white">
            Have you ever thought about moving to Canada?
          </Badge>
          <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
            Start your plan with a simple free estimate.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-zinc-700 sm:text-lg">
            Canada App helps you take the first step and keep exploring as your plan becomes more
            serious. Whether you are just starting or already comparing options, you can answer a
            few questions and get a clearer idea of where you stand.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-11 rounded-full px-6 text-sm font-semibold">
              <Link href="/estimate">
                Start your plan
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-11 rounded-full border-zinc-300 bg-white/80 px-6 text-sm font-semibold"
            >
              <Link href={secondaryHref}>{secondaryLabel}</Link>
            </Button>
          </div>

        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          {highlights.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="border-white/70 bg-white/85 shadow-none">
              <CardHeader className="pb-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-xl">{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-zinc-600">{description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <Badge variant="outline" className="rounded-full border-red-200 bg-red-50 text-red-800">
            How it works
          </Badge>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-950">
            Three simple steps
          </h2>
          <p className="mt-3 text-base leading-7 text-zinc-600">
            Built to feel easy at the start, while still being useful when you want to compare more
            serious options.
          </p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {steps.map((step) => (
            <Card key={step.number} className="border-zinc-200 bg-white shadow-none">
              <CardHeader className="pb-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
                  Step {step.number}
                </p>
                <CardTitle className="text-xl leading-tight">{step.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-zinc-600">{step.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="px-4 sm:px-6">
        <Card className="mx-auto w-full max-w-6xl border-red-200 bg-red-950 text-white shadow-[0_30px_120px_-60px_rgba(68,10,10,0.9)]">
          <CardContent className="flex flex-col gap-6 p-8 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-100/85">
                Ready to begin?
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight">
                Take the first step today.
              </h2>
              <p className="mt-3 text-sm leading-6 text-red-50/80">
                Start with the free estimate and build your plan one step at a time.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                variant="secondary"
                className="h-11 rounded-full bg-white px-6 text-sm font-semibold text-red-950 hover:bg-red-50"
              >
                <Link href="/estimate">Start your plan</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-11 rounded-full border-white/30 bg-white/10 px-6 text-sm font-semibold text-white hover:bg-white/20"
              >
                <Link href={secondaryHref}>{secondaryLabel}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
