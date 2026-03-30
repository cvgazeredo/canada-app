import type { CrsInput, CrsResult } from "@/lib/crs/types";

export type ProfileAssessmentMode = "basic" | "advanced";

const AUTO_SCORE_LABEL_PATTERN = /^CRS\s+\d+\b/i;

function hasAllZeroAbilityScores(scores: CrsInput["spouseLanguageScores"]): boolean {
  return (
    scores.speaking === 0 &&
    scores.listening === 0 &&
    scores.reading === 0 &&
    scores.writing === 0
  );
}

function formatLabelDate(value: Date | string): string {
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return parsed.toISOString().slice(0, 10);
}

export function inferProfileAssessmentMode(inputSnapshot: CrsInput): ProfileAssessmentMode {
  const matchesBasicAssumptions =
    inputSnapshot.maritalStatus === "single" &&
    inputSnapshot.spouseSituation === "none" &&
    inputSnapshot.spouseEducationLevel === "less_than_secondary" &&
    inputSnapshot.spouseCanadianExperienceYears === 0 &&
    hasAllZeroAbilityScores(inputSnapshot.spouseLanguageScores) &&
    inputSnapshot.educationCredentialAssessmentStatus === "no_valid_eca_or_pending" &&
    inputSnapshot.hasProvincialNomination === false;

  return matchesBasicAssumptions ? "basic" : "advanced";
}

export function buildAutoProfileLabel({
  assessmentMode,
  result,
  date = new Date(),
}: {
  assessmentMode: ProfileAssessmentMode;
  result: Pick<CrsResult, "total" | "competitivenessTier">;
  date?: Date;
}): string {
  const datePart = formatLabelDate(date);

  if (assessmentMode === "basic") {
    return `Basic first assessment - ${datePart}`;
  }

  return `CRS ${result.total} (${result.competitivenessTier}) - ${datePart}`;
}

export function getSavedProfileDisplayLabel({
  label,
  assessmentMode,
  createdAt,
}: {
  label: string;
  assessmentMode: ProfileAssessmentMode;
  createdAt: Date | string;
}): string {
  if (assessmentMode !== "basic" || !AUTO_SCORE_LABEL_PATTERN.test(label)) {
    return label;
  }

  return `Basic first assessment - ${formatLabelDate(createdAt)}`;
}
