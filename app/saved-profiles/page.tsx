import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import SavedProfilesTable from "@/components/saved-profiles-table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { findUserById, listProfilesByUser } from "@/lib/data/store";

export default async function SavedProfilesPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login?redirectTo=%2Fsaved-profiles");
  }

  const user = await findUserById(userId);
  if (!user) {
    redirect("/login?redirectTo=%2Fsaved-profiles");
  }

  const profiles = await listProfilesByUser(userId);

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 sm:px-6">
      <Card className="mx-auto w-full max-w-5xl">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
                Canada App
              </p>
              <CardTitle className="mt-2">Saved Profiles</CardTitle>
              <CardDescription className="mt-1">
                Signed in as {user.email}. Profiles contain educational CRS snapshots only.
              </CardDescription>
            </div>
            <Link href="/estimate" className={buttonVariants({ variant: "outline" })}>
              Back to free estimator
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {profiles.length === 0 ? (
            <Alert>
              <AlertDescription>
                No saved profiles yet. Complete a CRS calculation and choose{" "}
                <strong>Save this profile</strong>.
              </AlertDescription>
            </Alert>
          ) : (
            <SavedProfilesTable profiles={profiles} />
          )}

          <p className="mt-6 text-xs text-zinc-500">
            Educational estimate only. Canada App is not legal advice and does not guarantee invitation
            or immigration approval.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
