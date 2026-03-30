import { createHash } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { calculateCrs } from "@/lib/crs/calculator";
import type { CrsInput } from "@/lib/crs/types";
import { validateCrsInput } from "@/lib/crs/validation";
import { createOrGetProfile, findUserById, listProfilesByUser } from "@/lib/data/store";
import {
  buildAutoProfileLabel,
  inferProfileAssessmentMode,
} from "@/lib/profiles/assessment-mode";
import { sanitizeProfileLabel } from "@/lib/profiles/title";

type SaveProfilePayload = {
  payload: unknown;
  label?: unknown;
  idempotencyKey?: unknown;
};

function sanitizeIdempotencyKey(input: unknown): string | null {
  if (typeof input !== "string") {
    return null;
  }
  const trimmed = input.trim();
  if (trimmed.length < 8 || trimmed.length > 120) {
    return null;
  }
  return trimmed;
}

function hashInput(input: CrsInput, rulesetVersion: string): string {
  return createHash("sha256")
    .update(JSON.stringify(input))
    .update("|")
    .update(rulesetVersion)
    .digest("hex");
}

export async function GET() {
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

  const profiles = await listProfilesByUser(userId);
  return NextResponse.json({
    ok: true,
    profiles,
  });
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

  let body: SaveProfilePayload;
  try {
    body = (await request.json()) as SaveProfilePayload;
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid JSON payload.",
      },
      { status: 400 },
    );
  }

  const idempotencyKey = sanitizeIdempotencyKey(body.idempotencyKey);
  if (!idempotencyKey) {
    return NextResponse.json(
      {
        ok: false,
        error: "A valid idempotency key is required.",
      },
      { status: 400 },
    );
  }

  const validation = validateCrsInput(body.payload);
  if (!validation.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: "Validation failed.",
        details: validation.errors,
      },
      { status: 400 },
    );
  }

  const deterministicResult = calculateCrs(validation.data);
  const snapshotHash = hashInput(validation.data, deterministicResult.rulesetVersion);
  const assessmentMode = inferProfileAssessmentMode(validation.data);
  const label = sanitizeProfileLabel(
    body.label,
    buildAutoProfileLabel({
      assessmentMode,
      result: deterministicResult,
    }),
  );

  const saveResult = await createOrGetProfile({
    userId,
    label,
    inputSnapshot: validation.data,
    resultSnapshot: deterministicResult,
    snapshotHash,
    idempotencyKey,
  });

  return NextResponse.json(
    {
      ok: true,
      created: saveResult.created,
      profile: saveResult.profile,
    },
    { status: saveResult.created ? 201 : 200 },
  );
}
