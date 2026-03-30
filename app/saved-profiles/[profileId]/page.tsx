import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/auth";
import ProfileTitleEditor from "@/components/profile-title-editor";
import RequestDetailedAnalysisButton from "@/components/request-detailed-analysis-button";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CrsComponent, CrsInput, CrsResult } from "@/lib/crs/types";
import {
  PROVINCE_OPTIONS,
  buildEmptyProvincialSignalsResult,
  getProvinceSignalLevelLabel,
} from "@/lib/crs/provincial-signals";
import { findUserById, getProfileByIdForUser } from "@/lib/data/store";

type PageProps = {
  params: Promise<{
    profileId: string;
  }>;
};

type SummaryField = {
  label: string;
  value: string;
};

type SummaryCardProps = {
  title: string;
  fields: SummaryField[];
};

type ResponseRow = {
  question: string;
  answer: string;
};

const PROFESSION_MARKET_LABELS: Record<CrsInput["professionMarketCategory"], string> = {
  healthcare_social_services: "Healthcare and social services",
  stem: "STEM (science, technology, engineering, math)",
  trades: "Trades",
  agriculture_agri_food: "Agriculture and agri-food",
  education: "Education",
  other_or_not_sure: "Other / not sure",
};

const EDUCATION_LABELS: Record<CrsInput["educationLevel"], string> = {
  less_than_secondary: "Less than secondary",
  secondary: "Secondary school",
  one_year_post_secondary: "1-year post-secondary",
  two_year_post_secondary: "2-year post-secondary",
  bachelors_or_three_year: "Bachelor's or 3+ year credential",
  two_or_more_credentials: "Two or more credentials",
  masters_or_professional: "Master's or professional degree",
  doctoral: "Doctoral degree",
};

const LANGUAGE_TYPE_LABELS: Record<CrsInput["firstLanguageType"], string> = {
  english: "English",
  french: "French",
};

const SECOND_LANGUAGE_LABELS: Record<CrsInput["secondLanguageType"], string> = {
  none: "None",
  english: "English",
  french: "French",
};

const CANADIAN_STUDY_LEVEL_LABELS: Record<CrsInput["canadianStudyLevel"], string> = {
  none: "None",
  one_or_two_year: "One- or two-year credential",
  three_or_more_year: "Three-year+ credential or graduate degree",
};

const EDUCATION_CREDENTIAL_ASSESSMENT_STATUS_LABELS: Record<
  CrsInput["educationCredentialAssessmentStatus"],
  string
> = {
  not_required: "Not required (credential completed in Canada)",
  has_valid_eca: "Valid foreign-education assessment available (ECA)",
  no_valid_eca_or_pending: "No valid foreign-education assessment yet / in progress (ECA)",
};

const SPOUSE_SITUATION_LABELS: Record<CrsInput["spouseSituation"], string> = {
  none: "Not applicable (single)",
  accompanying: "Accompanying",
  non_accompanying_or_citizen_or_pr: "Not accompanying / citizen / permanent resident (PR)",
};

const EXAM_TYPE_LABELS: Record<string, string> = {
  ielts_general: "IELTS General",
  celpip_general: "CELPIP-General",
  pte_core: "PTE Core",
  tef_canada: "TEF Canada",
  tcf_canada: "TCF Canada",
};

const RESULT_GROUP_ORDER = [
  "core",
  "spouse",
  "transferability",
  "additional",
  "other",
] as const;

type ResultGroupKey = (typeof RESULT_GROUP_ORDER)[number];

const RESULT_GROUP_LABELS: Record<ResultGroupKey, string> = {
  core: "Core Human Capital",
  spouse: "Spouse Factors",
  transferability: "Skill Transferability",
  additional: "Additional Factors",
  other: "Other Rules",
};

function SummaryCard({ title, fields }: SummaryCardProps) {
  return (
    <Card className="rounded-xl border-zinc-200 bg-zinc-50 shadow-none">
      <CardHeader className="p-4 pb-0">
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <dl className="grid gap-2 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={`${title}-${field.label}`} className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
            <dt className="text-xs font-medium text-zinc-500">{field.label}</dt>
            <dd className="mt-0.5 text-sm font-medium text-zinc-900">{field.value}</dd>
          </div>
        ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}

function formatYears(value: number): string {
  return `${value} year${value === 1 ? "" : "s"}`;
}

function formatYesNo(value: boolean): string {
  return value ? "Yes" : "No";
}

function formatProvincePreferences(preferredProvinces: CrsInput["preferredProvinces"]): string {
  if (preferredProvinces.length === 0) {
    return "None selected";
  }

  return preferredProvinces
    .map((code) => PROVINCE_OPTIONS.find((option) => option.code === code)?.label ?? code)
    .join(", ");
}

function formatAbilityScores(scores: CrsInput["firstLanguageScores"]): string {
  return `S ${scores.speaking} / L ${scores.listening} / R ${scores.reading} / W ${scores.writing}`;
}

function formatRawExamScores(
  scores: NonNullable<CrsInput["languageInputEvidence"]["firstLanguage"]["exam"]>["rawScores"],
): string {
  return `S ${scores.speaking ?? "-"} / L ${scores.listening ?? "-"} / R ${scores.reading ?? "-"} / W ${scores.writing ?? "-"}`;
}

function formatSelfAssessmentLevel(value: string | null): string {
  if (!value) {
    return "-";
  }
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatExamType(value: string): string {
  return EXAM_TYPE_LABELS[value] ?? value;
}

function getTierUiConfig(tier: CrsResult["competitivenessTier"]) {
  if (tier === "high") {
    return {
      label: "High",
      panelClassName:
        "border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-emerald-100/70",
      badgeClassName: "border border-emerald-300 bg-emerald-100 text-emerald-900",
      rowClassName: "border-emerald-200 bg-emerald-50/80",
      dotClassName: "bg-emerald-600",
    };
  }

  if (tier === "moderate") {
    return {
      label: "Moderate",
      panelClassName:
        "border-amber-300 bg-gradient-to-br from-amber-50 via-white to-amber-100/70",
      badgeClassName: "border border-amber-300 bg-amber-100 text-amber-900",
      rowClassName: "border-amber-200 bg-amber-50/80",
      dotClassName: "bg-amber-600",
    };
  }

  return {
    label: "Low",
    panelClassName: "border-rose-300 bg-gradient-to-br from-rose-50 via-white to-rose-100/70",
    badgeClassName: "border border-rose-300 bg-rose-100 text-rose-900",
    rowClassName: "border-rose-200 bg-rose-50/80",
    dotClassName: "bg-rose-600",
  };
}

function getProvincialSignalBadgeClass(level: CrsResult["provincialSignals"]["signals"][number]["level"]): string {
  if (level === "high") {
    return "border-emerald-300 bg-emerald-100 text-emerald-900";
  }
  if (level === "moderate") {
    return "border-amber-300 bg-amber-100 text-amber-900";
  }
  if (level === "low") {
    return "border-blue-300 bg-blue-100 text-blue-900";
  }
  return "border-zinc-300 bg-zinc-100 text-zinc-900";
}

function getBasicAssessmentCopy(tier: CrsResult["competitivenessTier"]) {
  if (tier === "high") {
    return {
      title: "Strong starting profile",
      summary: "Your current profile appears competitive in this first assessment.",
    };
  }

  if (tier === "moderate") {
    return {
      title: "Promising profile with room to improve",
      summary:
        "Your first assessment shows a solid base with clear areas that can be strengthened.",
    };
  }

  return {
    title: "Early-stage profile",
    summary:
      "Your first assessment suggests more profile-building steps may be needed before becoming competitive.",
  };
}

function getLanguageInputModeLabel(mode: CrsInput["languageInputEvidence"]["inputMode"]): string {
  if (mode === "self_assessment") {
    return "Self-assessment";
  }
  if (mode === "exam") {
    return "Official exam scores";
  }
  return "Single CLB/NCLC level";
}

function getResultGroupFromRuleId(ruleId: string): ResultGroupKey {
  if (ruleId.startsWith("core.")) {
    return "core";
  }
  if (ruleId.startsWith("spouse.")) {
    return "spouse";
  }
  if (ruleId.startsWith("transfer.")) {
    return "transferability";
  }
  if (ruleId.startsWith("additional.")) {
    return "additional";
  }
  return "other";
}

function groupResultComponents(components: CrsComponent[]): Record<ResultGroupKey, CrsComponent[]> {
  const grouped: Record<ResultGroupKey, CrsComponent[]> = {
    core: [],
    spouse: [],
    transferability: [],
    additional: [],
    other: [],
  };

  for (const component of components) {
    grouped[getResultGroupFromRuleId(component.ruleId)].push(component);
  }

  return grouped;
}

export default async function SavedProfileDetailPage({ params }: PageProps) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    redirect("/login?redirectTo=%2Fsaved-profiles");
  }

  const user = await findUserById(userId);
  if (!user) {
    redirect("/login?redirectTo=%2Fsaved-profiles");
  }

  const { profileId } = await params;
  const profile = await getProfileByIdForUser(profileId, userId);
  if (!profile) {
    notFound();
  }

  const isBasicAssessmentProfile = profile.assessmentMode === "basic";
  const tierUiConfig = getTierUiConfig(profile.resultSnapshot.competitivenessTier);
  const basicAssessmentCopy = getBasicAssessmentCopy(profile.resultSnapshot.competitivenessTier);
  const groupedResultComponents = groupResultComponents(profile.resultSnapshot.components);
  const knownProvinceCodes = new Set(PROVINCE_OPTIONS.map((option) => option.code));
  const preferredProvinces = Array.isArray(profile.inputSnapshot.preferredProvinces)
    ? profile.inputSnapshot.preferredProvinces.filter((code): code is CrsInput["preferredProvinces"][number] =>
        typeof code === "string" && knownProvinceCodes.has(code as CrsInput["preferredProvinces"][number]),
      )
    : [];
  const interestedInProvincialPrograms =
    typeof profile.inputSnapshot.interestedInProvincialPrograms === "boolean"
      ? profile.inputSnapshot.interestedInProvincialPrograms
      : true;
  const willingToLiveInRemoteAreas =
    typeof profile.inputSnapshot.willingToLiveInRemoteAreas === "boolean"
      ? profile.inputSnapshot.willingToLiveInRemoteAreas
      : false;
  const provincialSignals = profile.resultSnapshot.provincialSignals ?? buildEmptyProvincialSignalsResult();
  const inputEvidence = profile.inputSnapshot.languageInputEvidence;
  const firstLanguageSummary = isBasicAssessmentProfile
    ? LANGUAGE_TYPE_LABELS[profile.inputSnapshot.firstLanguageType]
    : `${LANGUAGE_TYPE_LABELS[profile.inputSnapshot.firstLanguageType]} (${formatAbilityScores(profile.inputSnapshot.firstLanguageScores)})`;
  const secondLanguageSummary =
    profile.inputSnapshot.secondLanguageType === "none"
      ? "None"
      : isBasicAssessmentProfile
        ? SECOND_LANGUAGE_LABELS[profile.inputSnapshot.secondLanguageType]
        : `${SECOND_LANGUAGE_LABELS[profile.inputSnapshot.secondLanguageType]} (${formatAbilityScores(profile.inputSnapshot.secondLanguageScores)})`;
  const profileSummaryFields: SummaryField[] = [
    {
      label: "Assessment type",
      value: isBasicAssessmentProfile ? "Basic / first assessment" : "Advanced / full estimate",
    },
    { label: "Age", value: String(profile.inputSnapshot.age) },
    {
      label: "Profession area",
      value: PROFESSION_MARKET_LABELS[profile.inputSnapshot.professionMarketCategory],
    },
    {
      label: "Education level",
      value: EDUCATION_LABELS[profile.inputSnapshot.educationLevel],
    },
    {
      label: "Canadian study",
      value: CANADIAN_STUDY_LEVEL_LABELS[profile.inputSnapshot.canadianStudyLevel],
    },
  ];
  const languageAndExperienceFields: SummaryField[] = isBasicAssessmentProfile
    ? [
        {
          label: "Input method",
          value: getLanguageInputModeLabel(profile.inputSnapshot.languageInputEvidence.inputMode),
        },
        {
          label: "First official language",
          value: firstLanguageSummary,
        },
        {
          label: "Second official language",
          value: secondLanguageSummary,
        },
        {
          label: "First language self-assessment",
          value: formatSelfAssessmentLevel(inputEvidence.firstLanguage.selfAssessmentLevel),
        },
        {
          label: "Second language self-assessment",
          value: formatSelfAssessmentLevel(inputEvidence.secondLanguage.selfAssessmentLevel),
        },
        {
          label: "Canadian work experience",
          value: formatYears(profile.inputSnapshot.canadianExperienceYears),
        },
        {
          label: "Foreign work experience",
          value: formatYears(profile.inputSnapshot.foreignExperienceYears),
        },
      ]
    : [
        {
          label: "Input method",
          value: getLanguageInputModeLabel(profile.inputSnapshot.languageInputEvidence.inputMode),
        },
        {
          label: "First official language",
          value: firstLanguageSummary,
        },
        {
          label: "Second official language",
          value: secondLanguageSummary,
        },
        {
          label: "First language self-assessment",
          value: formatSelfAssessmentLevel(inputEvidence.firstLanguage.selfAssessmentLevel),
        },
        {
          label: "Second language self-assessment",
          value: formatSelfAssessmentLevel(inputEvidence.secondLanguage.selfAssessmentLevel),
        },
        {
          label: "First language exam response",
          value: inputEvidence.firstLanguage.exam
            ? `${formatExamType(inputEvidence.firstLanguage.exam.examType)} (${formatRawExamScores(inputEvidence.firstLanguage.exam.rawScores)})`
            : "Not provided",
        },
        {
          label: "Second language exam response",
          value: inputEvidence.secondLanguage.exam
            ? `${formatExamType(inputEvidence.secondLanguage.exam.examType)} (${formatRawExamScores(inputEvidence.secondLanguage.exam.rawScores)})`
            : "Not provided",
        },
        {
          label: "Canadian work experience",
          value: formatYears(profile.inputSnapshot.canadianExperienceYears),
        },
        {
          label: "Foreign work experience",
          value: formatYears(profile.inputSnapshot.foreignExperienceYears),
        },
      ];
  const additionalFactorsFields: SummaryField[] = [
    {
      label: "Trade certificate",
      value: formatYesNo(profile.inputSnapshot.hasTradeCertificate),
    },
    {
      label: "Valid job offer",
      value: formatYesNo(profile.inputSnapshot.hasValidJobOffer),
    },
    {
      label: "Sibling in Canada",
      value: formatYesNo(profile.inputSnapshot.hasSiblingInCanada),
    },
    {
      label: "Include provincial signals",
      value: formatYesNo(interestedInProvincialPrograms),
    },
    {
      label: "Preferred provinces",
      value: interestedInProvincialPrograms
        ? formatProvincePreferences(preferredProvinces)
        : "Disabled",
    },
    {
      label: "Remote/rural willingness",
      value: interestedInProvincialPrograms ? formatYesNo(willingToLiveInRemoteAreas) : "Disabled",
    },
  ];
  const advancedContextFields: SummaryField[] = isBasicAssessmentProfile
    ? []
    : [
        {
          label: "Marital status",
          value:
            profile.inputSnapshot.maritalStatus === "married"
              ? "Married / common-law"
              : "Single",
        },
        {
          label: "Spouse situation",
          value: SPOUSE_SITUATION_LABELS[profile.inputSnapshot.spouseSituation],
        },
        {
          label: "Education assessment (ECA)",
          value:
            EDUCATION_CREDENTIAL_ASSESSMENT_STATUS_LABELS[
              profile.inputSnapshot.educationCredentialAssessmentStatus
            ],
        },
        {
          label: "Provincial nomination",
          value: formatYesNo(profile.inputSnapshot.hasProvincialNomination),
        },
        {
          label: "Spouse education",
          value: EDUCATION_LABELS[profile.inputSnapshot.spouseEducationLevel],
        },
        {
          label: "Spouse Canadian work experience",
          value: formatYears(profile.inputSnapshot.spouseCanadianExperienceYears),
        },
        {
          label: "Spouse language response",
          value: formatAbilityScores(profile.inputSnapshot.spouseLanguageScores),
        },
        {
          label: "Spouse language exam response",
          value: inputEvidence.spouseLanguage.exam
            ? `${formatExamType(inputEvidence.spouseLanguage.exam.examType)} (${formatRawExamScores(inputEvidence.spouseLanguage.exam.rawScores)})`
            : "Not provided",
        },
      ];
  const userResponseRows: ResponseRow[] = [
    ...profileSummaryFields
      .filter((field) => field.label !== "Assessment type")
      .map((field) => ({
        question: field.label,
        answer: field.value,
      })),
    ...languageAndExperienceFields.map((field) => ({
      question: field.label,
      answer: field.value,
    })),
    ...additionalFactorsFields.map((field) => ({
      question: field.label,
      answer: field.value,
    })),
    ...advancedContextFields.map((field) => ({
      question: field.label,
      answer: field.value,
    })),
  ];

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 sm:px-6">
      <Card className="mx-auto w-full max-w-5xl">
        <CardContent className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
              Canada App
            </p>
            <ProfileTitleEditor profile={profile} variant="detail" />
            <p className="mt-1 text-sm text-zinc-600">
              Saved {formatDate(profile.updatedAt)}. Educational estimate only and not legal advice.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/saved-profiles"
              className={buttonVariants({ variant: "outline" })}
            >
              Back to saved profiles
            </Link>
            <Link
              href="/estimate"
              className={buttonVariants({ variant: "outline" })}
            >
              Free estimator
            </Link>
          </div>
        </div>

        <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-zinc-900">
                {isBasicAssessmentProfile
                  ? "Your First Assessment Snapshot"
                  : "Your Comprehensive Ranking System (CRS) Snapshot"}
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                {isBasicAssessmentProfile
                  ? "Educational first assessment only. Not legal advice and not a guarantee."
                  : "Educational estimate only. Not legal advice and not a guarantee."}
              </p>
            </div>
            <Badge variant="secondary" className="gap-2 rounded-full px-2.5 py-1 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
              <span>{isBasicAssessmentProfile ? "Basic mode snapshot" : "Advanced mode snapshot"}</span>
            </Badge>
          </div>

          <div className={`mt-4 rounded-xl border p-4 sm:p-5 ${tierUiConfig.panelClassName}`}>
            {isBasicAssessmentProfile ? (
              <div className="space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-600">
                  First Assessment Outcome
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-2xl font-semibold text-zinc-900">{basicAssessmentCopy.title}</p>
                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 ${tierUiConfig.rowClassName}`}
                  >
                    <span className="text-xs font-medium text-zinc-700">Competitiveness tier</span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${tierUiConfig.badgeClassName}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${tierUiConfig.dotClassName}`} />
                      {tierUiConfig.label}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-zinc-700">{basicAssessmentCopy.summary}</p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-600">
                      Estimated CRS Score
                    </p>
                    <p className="mt-1 text-4xl font-bold leading-none text-zinc-900 sm:text-[2.65rem]">
                      {profile.resultSnapshot.total}
                    </p>
                  </div>
                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 ${tierUiConfig.rowClassName}`}
                  >
                    <span className="text-xs font-medium text-zinc-700">Competitiveness tier</span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${tierUiConfig.badgeClassName}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${tierUiConfig.dotClassName}`} />
                      {tierUiConfig.label}
                    </span>
                  </div>
                </div>

                <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: "Core Human Capital",
                      value: profile.resultSnapshot.breakdown.coreHumanCapital,
                    },
                    {
                      label: "Spouse Factors",
                      value: profile.resultSnapshot.breakdown.spouseFactors,
                    },
                    {
                      label: "Skill Transferability",
                      value: profile.resultSnapshot.breakdown.skillTransferability,
                    },
                    {
                      label: "Additional Factors",
                      value: profile.resultSnapshot.breakdown.additionalFactors,
                    },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg border border-zinc-200 bg-white px-3 py-2.5">
                      <dt className="text-xs font-medium text-zinc-500">{item.label}</dt>
                      <dd className="mt-1 text-2xl font-semibold text-zinc-900">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </div>
        </section>

        <RequestDetailedAnalysisButton
          profileId={profile.id}
          assessmentMode={isBasicAssessmentProfile ? "basic" : "advanced"}
          detailedAnalysisPaymentStatus={profile.detailedAnalysisPaymentStatus}
          detailedAnalysisPaymentConfirmedAt={profile.detailedAnalysisPaymentConfirmedAt}
        />

        <section className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-sm font-semibold text-zinc-900">Your responses</p>
          <p className="mt-1 text-sm text-zinc-600">
            Answers captured from this saved assessment.
          </p>
          <div className="mt-4 grid gap-4">
            <SummaryCard title="Profile Responses" fields={profileSummaryFields} />
            <SummaryCard title="Language and Experience Responses" fields={languageAndExperienceFields} />
            <SummaryCard title="Additional Factor Responses" fields={additionalFactorsFields} />
            {advancedContextFields.length > 0 ? (
              <SummaryCard title="Advanced and Spouse Responses" fields={advancedContextFields} />
            ) : null}
          </div>
          <div className="mt-4 rounded-xl border border-zinc-200 bg-white">
            <div className="border-b border-zinc-200 px-4 py-3">
              <p className="text-sm font-semibold text-zinc-900">Question and answer view</p>
            </div>
            <div className="divide-y divide-zinc-200">
              {userResponseRows.map((row) => (
                <div key={`${row.question}-${row.answer}`} className="grid gap-1 px-4 py-3 sm:grid-cols-2 sm:gap-4">
                  <p className="text-sm font-medium text-zinc-700">{row.question}</p>
                  <p className="text-sm text-zinc-900">{row.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {interestedInProvincialPrograms ? (
          <section className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-sm font-semibold text-zinc-900">Provincial likelihood signals</p>
            <p className="mt-1 text-sm text-zinc-600">
              Educational signals only. They do not confirm program eligibility.
            </p>

            {provincialSignals.remoteFilterApplied &&
            provincialSignals.filteredOutProvinceCodes.length > 0 ? (
              <p className="mt-3 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-600">
                Remote/rural filter applied. Regional-focused provinces hidden:
                {" "}
                {provincialSignals.filteredOutProvinceCodes
                  .map((code) => PROVINCE_OPTIONS.find((option) => option.code === code)?.label ?? code)
                  .join(", ")}
                .
              </p>
            ) : null}

            {provincialSignals.signals.length === 0 ? (
              <p className="mt-3 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700">
                Provincial signals were not available for this older saved result snapshot.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {provincialSignals.signals.map((signal) => (
                  <article key={signal.ruleId} className="rounded-lg border border-zinc-200 bg-white p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-zinc-900">{signal.provinceName}</p>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${getProvincialSignalBadgeClass(signal.level)}`}
                      >
                        {getProvinceSignalLevelLabel(signal.level)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-zinc-600">{signal.reason}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : null}

        {isBasicAssessmentProfile ? null : (
          <section className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-sm font-semibold text-zinc-900">Details breakdown</p>
            <p className="mt-1 text-sm text-zinc-600">
              Component-level points and interpretation for this saved assessment.
            </p>

            <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-4">
              <p className="text-sm font-semibold text-zinc-900">Interpretation</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-600">
                {profile.resultSnapshot.explanation.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="mt-4 space-y-4">
              {RESULT_GROUP_ORDER.map((groupKey) => {
                const groupComponents = groupedResultComponents[groupKey];
                if (groupComponents.length === 0) {
                  return null;
                }

                return (
                  <div key={groupKey} className="rounded-xl border border-zinc-200 bg-white">
                    <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2">
                      <p className="text-sm font-semibold text-zinc-900">{RESULT_GROUP_LABELS[groupKey]}</p>
                    </div>

                    <div className="divide-y divide-zinc-200 sm:hidden">
                      {groupComponents.map((component) => (
                        <article key={`${groupKey}-mobile-${component.ruleId}`} className="space-y-2 p-3">
                          <p className="text-sm font-medium text-zinc-800">{component.label}</p>
                          <p className="text-sm font-semibold text-zinc-900">
                            {component.points > 0 ? `+${component.points}` : component.points}
                          </p>
                        </article>
                      ))}
                    </div>

                    <div className="hidden sm:block">
                      <Table className="table-fixed">
                        <TableHeader className="bg-zinc-100">
                          <TableRow>
                            <TableHead className="w-[84%] px-3 py-2">Component</TableHead>
                            <TableHead className="w-[16%] px-3 py-2 text-right">Points</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {groupComponents.map((component) => (
                            <TableRow
                              key={`${groupKey}-desktop-${component.ruleId}`}
                              className="border-t border-zinc-200"
                            >
                              <TableCell className="break-words px-3 py-2 align-top text-zinc-800">
                                {component.label}
                              </TableCell>
                              <TableCell className="px-3 py-2 text-right font-medium text-zinc-900">
                                {component.points > 0 ? `+${component.points}` : component.points}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <Collapsible className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <CollapsibleTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              className="h-auto w-full justify-start px-0 py-0 text-sm font-medium text-zinc-800 hover:bg-transparent [&[data-state=open]>svg]:rotate-180"
            >
              Technical references
              <ChevronDown className="ml-auto h-4 w-4 transition-transform" />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
                <p className="text-xs font-medium text-zinc-500">Ruleset Version</p>
                <p className="mt-0.5 text-sm font-semibold text-zinc-900">{profile.rulesetVersion}</p>
              </div>
              <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
                <p className="text-xs font-medium text-zinc-500">Source Revision Date</p>
                <p className="mt-0.5 text-sm font-semibold text-zinc-900">
                  {profile.resultSnapshot.sourceRevisionDate}
                </p>
              </div>
              <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 sm:col-span-2">
                <p className="text-xs font-medium text-zinc-500">Official Source</p>
                <a
                  href={profile.resultSnapshot.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-0.5 inline-block text-sm font-medium text-zinc-900 underline decoration-zinc-400 underline-offset-2 transition hover:text-zinc-700"
                >
                  IRCC CRS criteria
                </a>
              </div>
              <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 sm:col-span-2">
                <p className="text-xs font-medium text-zinc-500">Snapshot Hash</p>
                <p className="mt-0.5 break-all font-mono text-xs text-zinc-800">{profile.snapshotHash}</p>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        <p className="mt-6 text-xs text-zinc-500">
          Educational estimate only. Canada App is not legal advice and does not guarantee invitation
          or immigration approval.
        </p>
        </CardContent>
      </Card>
    </main>
  );
}
