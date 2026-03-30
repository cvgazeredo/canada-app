import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  findUserById,
  getProfileByIdForUser,
  updateProfileLabelForUser,
} from "@/lib/data/store";
import { sanitizeProfileLabel } from "@/lib/profiles/title";

type RouteContext = {
  params: Promise<{
    profileId: string;
  }>;
};

type UpdateProfilePayload = {
  label?: unknown;
};

export async function GET(_request: NextRequest, context: RouteContext) {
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

  const { profileId } = await context.params;
  if (!profileId || profileId.trim() === "") {
    return NextResponse.json(
      {
        ok: false,
        error: "Profile ID is required.",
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

  return NextResponse.json({
    ok: true,
    profile,
  });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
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

  const { profileId } = await context.params;
  if (!profileId || profileId.trim() === "") {
    return NextResponse.json(
      {
        ok: false,
        error: "Profile ID is required.",
      },
      { status: 400 },
    );
  }

  const existingProfile = await getProfileByIdForUser(profileId, userId);
  if (!existingProfile) {
    return NextResponse.json(
      {
        ok: false,
        error: "Profile not found.",
      },
      { status: 404 },
    );
  }

  let body: UpdateProfilePayload;
  try {
    body = (await request.json()) as UpdateProfilePayload;
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid JSON payload.",
      },
      { status: 400 },
    );
  }

  const label = sanitizeProfileLabel(body.label, existingProfile.label);
  const profile = await updateProfileLabelForUser(profileId, userId, label);

  if (!profile) {
    return NextResponse.json(
      {
        ok: false,
        error: "Profile not found.",
      },
      { status: 404 },
    );
  }

  return NextResponse.json({
    ok: true,
    profile,
  });
}
