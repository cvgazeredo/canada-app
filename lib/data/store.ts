import { Prisma } from "@prisma/client";

import type { CrsInput, CrsResult } from "@/lib/crs/types";
import { prisma } from "@/lib/db/prisma";
import { DETAILED_ANALYSIS_FEATURE_KEY } from "@/lib/payments/checkout";
import {
  type ProfileAssessmentMode,
  inferProfileAssessmentMode,
} from "@/lib/profiles/assessment-mode";

export type UserRecord = {
  id: string;
  email: string;
  createdAt: string;
  updatedAt: string;
};

export type UserAuthRecord = UserRecord & {
  passwordHash: string | null;
};

export type SavedProfileSummary = {
  id: string;
  label: string;
  assessmentMode: ProfileAssessmentMode;
  total: number;
  competitivenessTier: CrsResult["competitivenessTier"];
  rulesetVersion: string;
  snapshotHash: string;
  detailedAnalysisPaymentStatus: "not_paid" | "confirmed";
  detailedAnalysisPaymentConfirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SavedProfileDetail = SavedProfileSummary & {
  inputSnapshot: CrsInput;
  resultSnapshot: CrsResult;
};

type CreateProfileInput = {
  userId: string;
  label: string;
  inputSnapshot: CrsInput;
  resultSnapshot: CrsResult;
  snapshotHash: string;
  idempotencyKey: string;
};

type DetailedAnalysisPaymentInput = {
  userId: string;
  profileId: string;
  featureKey: string;
  profileSnapshotHash: string;
  stripeEventId: string;
  stripeEventType: string;
  stripeCheckoutSessionId: string;
  stripePaymentIntentId: string | null;
  amountTotal: number;
  currency: string;
  paidAt: Date;
};

type DetailedAnalysisPaymentRecordResult =
  | {
      ok: true;
      created: boolean;
      paymentId: string;
      replayReason: "duplicate_event" | "duplicate_session" | null;
    }
  | {
      ok: false;
      reason: "profile_not_found" | "snapshot_hash_mismatch";
    };

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toUserRecord(user: {
  id: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}): UserRecord {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

function toUserAuthRecord(user: {
  id: string;
  email: string;
  passwordHash: string | null;
  createdAt: Date;
  updatedAt: Date;
}): UserAuthRecord {
  return {
    ...toUserRecord(user),
    passwordHash: user.passwordHash,
  };
}

function toSavedProfileSummary(profile: {
  id: string;
  label: string;
  inputSnapshot: Prisma.JsonValue;
  resultTotal: number;
  competitivenessTier: string;
  rulesetVersion: string;
  snapshotHash: string;
  detailedAnalysisPayments: Array<{
    paidAt: Date;
  }>;
  createdAt: Date;
  updatedAt: Date;
}): SavedProfileSummary {
  const latestPayment = profile.detailedAnalysisPayments[0] ?? null;

  return {
    id: profile.id,
    label: profile.label,
    assessmentMode: inferProfileAssessmentMode(profile.inputSnapshot as CrsInput),
    total: profile.resultTotal,
    competitivenessTier: profile.competitivenessTier as CrsResult["competitivenessTier"],
    rulesetVersion: profile.rulesetVersion,
    snapshotHash: profile.snapshotHash,
    detailedAnalysisPaymentStatus: latestPayment ? "confirmed" : "not_paid",
    detailedAnalysisPaymentConfirmedAt: latestPayment ? latestPayment.paidAt.toISOString() : null,
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  };
}

export async function findUserById(userId: string): Promise<UserRecord | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return user ? toUserRecord(user) : null;
}

export async function findUserByEmail(emailInput: string): Promise<UserAuthRecord | null> {
  const email = normalizeEmail(emailInput);
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return user ? toUserAuthRecord(user) : null;
}

export async function createUserWithPassword(
  emailInput: string,
  passwordHash: string,
): Promise<UserRecord> {
  const email = normalizeEmail(emailInput);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
    },
    select: {
      id: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return toUserRecord(user);
}

export async function setUserPasswordHash(
  userId: string,
  passwordHash: string,
): Promise<UserRecord> {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash,
      updatedAt: new Date(),
    },
    select: {
      id: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return toUserRecord(user);
}

export async function listProfilesByUser(userId: string): Promise<SavedProfileSummary[]> {
  const profiles = await prisma.profile.findMany({
    where: { userId },
    orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      label: true,
      inputSnapshot: true,
      resultTotal: true,
      competitivenessTier: true,
      rulesetVersion: true,
      snapshotHash: true,
      detailedAnalysisPayments: {
        where: {
          featureKey: DETAILED_ANALYSIS_FEATURE_KEY,
          status: "confirmed",
        },
        orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
        select: {
          paidAt: true,
        },
        take: 1,
      },
      createdAt: true,
      updatedAt: true,
    },
  });

  return profiles.map(toSavedProfileSummary);
}

export async function getProfileByIdForUser(
  profileId: string,
  userId: string,
): Promise<SavedProfileDetail | null> {
  const profile = await prisma.profile.findFirst({
    where: {
      id: profileId,
      userId,
    },
    select: {
      id: true,
      label: true,
      inputSnapshot: true,
      resultTotal: true,
      competitivenessTier: true,
      rulesetVersion: true,
      snapshotHash: true,
      detailedAnalysisPayments: {
        where: {
          featureKey: DETAILED_ANALYSIS_FEATURE_KEY,
          status: "confirmed",
        },
        orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
        select: {
          paidAt: true,
        },
        take: 1,
      },
      createdAt: true,
      updatedAt: true,
      resultSnapshot: true,
    },
  });

  if (!profile) {
    return null;
  }

  return {
    ...toSavedProfileSummary(profile),
    inputSnapshot: profile.inputSnapshot as CrsInput,
    resultSnapshot: profile.resultSnapshot as CrsResult,
  };
}

export async function updateProfileLabelForUser(
  profileId: string,
  userId: string,
  label: string,
): Promise<SavedProfileSummary | null> {
  const existing = await prisma.profile.findFirst({
    where: {
      id: profileId,
      userId,
    },
    select: {
      id: true,
    },
  });

  if (!existing) {
    return null;
  }

  const profile = await prisma.profile.update({
    where: {
      id: profileId,
    },
    data: {
      label,
      updatedAt: new Date(),
    },
    select: {
      id: true,
      label: true,
      inputSnapshot: true,
      resultTotal: true,
      competitivenessTier: true,
      rulesetVersion: true,
      snapshotHash: true,
      detailedAnalysisPayments: {
        where: {
          featureKey: DETAILED_ANALYSIS_FEATURE_KEY,
          status: "confirmed",
        },
        orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
        select: {
          paidAt: true,
        },
        take: 1,
      },
      createdAt: true,
      updatedAt: true,
    },
  });

  return toSavedProfileSummary(profile);
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function createOrGetProfile(
  input: CreateProfileInput,
): Promise<{ created: boolean; profile: SavedProfileSummary }> {
  try {
    const createdProfile = await prisma.profile.create({
      data: {
        userId: input.userId,
        label: input.label,
        inputSnapshot: input.inputSnapshot as Prisma.InputJsonValue,
        resultSnapshot: input.resultSnapshot as Prisma.InputJsonValue,
        snapshotHash: input.snapshotHash,
        idempotencyKey: input.idempotencyKey,
        resultTotal: input.resultSnapshot.total,
        competitivenessTier: input.resultSnapshot.competitivenessTier,
        rulesetVersion: input.resultSnapshot.rulesetVersion,
      },
      select: {
        id: true,
        label: true,
        inputSnapshot: true,
        resultTotal: true,
        competitivenessTier: true,
        rulesetVersion: true,
        snapshotHash: true,
        detailedAnalysisPayments: {
          where: {
            featureKey: DETAILED_ANALYSIS_FEATURE_KEY,
            status: "confirmed",
          },
          orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
          select: {
            paidAt: true,
          },
          take: 1,
        },
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      created: true,
      profile: toSavedProfileSummary(createdProfile),
    };
  } catch (error) {
    if (!isUniqueConstraintError(error)) {
      throw error;
    }

    const existing = await prisma.profile.findUnique({
      where: {
        userId_idempotencyKey: {
          userId: input.userId,
          idempotencyKey: input.idempotencyKey,
        },
      },
      select: {
        id: true,
        label: true,
        inputSnapshot: true,
        resultTotal: true,
        competitivenessTier: true,
        rulesetVersion: true,
        snapshotHash: true,
        detailedAnalysisPayments: {
          where: {
            featureKey: DETAILED_ANALYSIS_FEATURE_KEY,
            status: "confirmed",
          },
          orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
          select: {
            paidAt: true,
          },
          take: 1,
        },
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!existing) {
      throw error;
    }

    return {
      created: false,
      profile: toSavedProfileSummary(existing),
    };
  }
}

export async function recordConfirmedDetailedAnalysisPayment(
  input: DetailedAnalysisPaymentInput,
): Promise<DetailedAnalysisPaymentRecordResult> {
  return prisma.$transaction(async (tx) => {
    const profile = await tx.profile.findFirst({
      where: {
        id: input.profileId,
        userId: input.userId,
      },
      select: {
        snapshotHash: true,
      },
    });

    if (!profile) {
      return {
        ok: false,
        reason: "profile_not_found",
      };
    }

    if (profile.snapshotHash !== input.profileSnapshotHash) {
      return {
        ok: false,
        reason: "snapshot_hash_mismatch",
      };
    }

    const existingByEvent = await tx.detailedAnalysisPayment.findUnique({
      where: {
        stripeEventId: input.stripeEventId,
      },
      select: {
        id: true,
      },
    });

    if (existingByEvent) {
      return {
        ok: true,
        created: false,
        paymentId: existingByEvent.id,
        replayReason: "duplicate_event",
      };
    }

    const existingBySession = await tx.detailedAnalysisPayment.findUnique({
      where: {
        stripeCheckoutSessionId: input.stripeCheckoutSessionId,
      },
      select: {
        id: true,
      },
    });

    if (existingBySession) {
      return {
        ok: true,
        created: false,
        paymentId: existingBySession.id,
        replayReason: "duplicate_session",
      };
    }

    const createdPayment = await tx.detailedAnalysisPayment.create({
      data: {
        userId: input.userId,
        profileId: input.profileId,
        featureKey: input.featureKey,
        status: "confirmed",
        profileSnapshotHash: input.profileSnapshotHash,
        stripeEventId: input.stripeEventId,
        stripeEventType: input.stripeEventType,
        stripeCheckoutSessionId: input.stripeCheckoutSessionId,
        stripePaymentIntentId: input.stripePaymentIntentId,
        amountTotal: input.amountTotal,
        currency: input.currency,
        paidAt: input.paidAt,
      },
      select: {
        id: true,
      },
    });

    return {
      ok: true,
      created: true,
      paymentId: createdPayment.id,
      replayReason: null,
    };
  });
}
