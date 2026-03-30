import { NextResponse } from "next/server";

import { calculateCrs } from "@/lib/crs/calculator";
import { validateCrsInput } from "@/lib/crs/validation";

export async function POST(request: Request) {
  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Invalid JSON payload.",
      },
      { status: 400 },
    );
  }

  const validation = validateCrsInput(payload);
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

  return NextResponse.json({
    ok: true,
    result: calculateCrs(validation.data),
  });
}
