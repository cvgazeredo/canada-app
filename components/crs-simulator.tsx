"use client";

import Link from "next/link";
import * as React from "react";
import { useSession } from "next-auth/react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Info, Lightbulb } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select as SelectRoot,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type {
  AbilityScores,
  CrsInput,
  CrsResult,
  EducationLevel,
  NullableAbilityScores,
  ProvinceCode,
  ProfessionMarketCategory,
} from "@/lib/crs/types";
import {
  PROVINCE_OPTIONS,
  buildEmptyProvincialSignalsResult,
  getProvinceSignalLevelLabel,
} from "@/lib/crs/provincial-signals";
import { buildAutoProfileLabel } from "@/lib/profiles/assessment-mode";
import {
  ALL_EXAM_OPTIONS,
  clbFromSelfAssessment,
  convertExamScoreToClb,
  defaultExamTypeForLanguage,
  getExamInputConfig,
  getExamTypeOptionsForLanguage,
  isExamTypeCompatibleWithLanguage,
  type LanguageExamType,
  type LanguageInputMode,
  type LanguageSelfAssessmentLevel,
  LANGUAGE_SELF_ASSESSMENT_OPTIONS,
} from "@/lib/crs/language-conversion";
import { validateCrsInput } from "@/lib/crs/validation";

const STORAGE_KEY = "canada_app_guest_crs_v3";
const AUTO_UPDATE_TOAST_MESSAGE = "Final results updated based on your new input.";
const PROFILE_LABEL_MAX_LENGTH = 80;
const ADVANCED_TOTAL_STEPS = 6;
const BASIC_TOTAL_STEPS = 4;
const STEP_TITLES: Record<number, string> = {
  1: "Profile Basics",
  2: "Education Credentials",
  3: "Language Scores",
  4: "Experience And Additional Factors",
  5: "Provincial Preferences",
  6: "Review",
};

const BASIC_STEP_TITLES: Record<number, string> = {
  1: "Profile And Education",
  2: "Language",
  3: "Experience And Factors",
  4: "Provincial Preferences",
};

const STEP_GUIDANCE: Record<
  number,
  { label: string; title: string; description: string; tip: string }
> = {
  1: {
    label: "Step focus",
    title: "Set your profile baseline",
    description: "Choose your marital pathway first. This controls whether spouse inputs appear later.",
    tip: "Tip: spouse factor details are optional, even when spouse is accompanying.",
  },
  2: {
    label: "Step focus",
    title: "Capture education context",
    description:
      "Select your highest education and whether your foreign education was officially assessed.",
    tip: "Tip: if spouse is accompanying, spouse education can be added or skipped.",
  },
  3: {
    label: "Step focus",
    title: "Add language by ability",
    description:
      "Use self-assessment, single CLB/NCLC, or official exam scores with auto-conversion.",
    tip: "You can start with self-assessment and switch to official exam scores later.",
  },
  4: {
    label: "Step focus",
    title: "Prioritize high-impact extras",
    description:
      "Set work-experience years first, then high-impact additional factors such as nomination and Canadian study.",
    tip: "Tip: set high-impact factors first, then complete optional factors.",
  },
  5: {
    label: "Step focus",
    title: "Set provincial preferences",
    description:
      "Choose whether to include provincial-program signals, then optionally select provinces and remote/rural openness.",
    tip: "Tip: you can keep this off and still complete your free CRS estimate.",
  },
  6: {
    label: "Step focus",
    title: "Final review before calculation",
    description:
      "Check key inputs and calculate your educational Comprehensive Ranking System (CRS) estimate.",
    tip: "Tip: you can go back and adjust any section before submitting.",
  },
};

const BASIC_STEP_GUIDANCE_OVERRIDES: Partial<
  Record<number, { label: string; title: string; description: string; tip: string }>
> = {
  1: {
    label: "Step focus",
    title: "Set your baseline profile",
    description: "Start with your age, profession area, and highest education.",
    tip: "Tip: you can refine technical details later in Advanced mode if needed.",
  },
  2: {
    label: "Step focus",
    title: "Capture language level",
    description: "Choose your official languages and your best language self-assessment.",
    tip: "Tip: you can update language info later when you have official test scores.",
  },
  3: {
    label: "Step focus",
    title: "Capture experience and factors",
    description: "Add work experience and high-impact profile factors for this first assessment.",
    tip: "Tip: use your best estimate with whole-year values.",
  },
  4: {
    label: "Step focus",
    title: "Choose provincial-signal preferences",
    description:
      "Decide whether to include provincial-program signals, and optionally choose province preferences.",
    tip: "Tip: this setting only controls provincial signal visibility, not your core CRS estimate.",
  },
};

const DEFAULT_ABILITY_STRINGS = {
  speaking: "0",
  listening: "0",
  reading: "0",
  writing: "0",
};

const EMPTY_ABILITY_STRINGS = {
  speaking: "",
  listening: "",
  reading: "",
  writing: "",
};

const WHOLE_CLB_OPTIONS = Array.from({ length: 11 }, (_, index) => String(index));
const CANADIAN_EXPERIENCE_OPTIONS = Array.from({ length: 6 }, (_, index) => String(index));
const FOREIGN_EXPERIENCE_OPTIONS = Array.from({ length: 11 }, (_, index) => String(index));

type AbilityStringScores = {
  speaking: string;
  listening: string;
  reading: string;
  writing: string;
};

const EMPTY_SELECT_VALUE = "__empty__";

type WizardSelectProps = Omit<
  React.ComponentPropsWithoutRef<typeof SelectTrigger>,
  "children" | "onChange"
> & {
  value?: string;
  defaultValue?: string;
  onChange?: (event: { target: { value: string } }) => void;
  children: React.ReactNode;
  placeholder?: string;
};

const Select = React.forwardRef<
  React.ElementRef<typeof SelectTrigger>,
  WizardSelectProps
>(({ value, defaultValue, onChange, children, placeholder = "Select", ...props }, ref) => {
  const mappedValue =
    typeof value === "string"
      ? value === ""
        ? EMPTY_SELECT_VALUE
        : value
      : undefined;
  const mappedDefaultValue =
    typeof defaultValue === "string"
      ? defaultValue === ""
        ? EMPTY_SELECT_VALUE
        : defaultValue
      : undefined;

  return (
    <SelectRoot
      value={mappedValue}
      defaultValue={mappedDefaultValue}
      onValueChange={(next) => {
        const mappedNext = next === EMPTY_SELECT_VALUE ? "" : next;
        onChange?.({ target: { value: mappedNext } });
      }}
      disabled={props.disabled}
    >
      <SelectTrigger ref={ref} {...props}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {children}
      </SelectContent>
    </SelectRoot>
  );
});
Select.displayName = "WizardSelect";

type WizardMode = "basic" | "advanced";

type SpouseNonAccompanyingReason = "" | "not_accompanying" | "spouse_citizen_or_pr";

type FormState = {
  age: string;
  professionMarketCategory: CrsInput["professionMarketCategory"] | "";
  maritalStatus: CrsInput["maritalStatus"] | "";
  spouseSituation: CrsInput["spouseSituation"] | "";
  spouseNonAccompanyingReason: SpouseNonAccompanyingReason;
  educationLevel: CrsInput["educationLevel"] | "";
  educationCredentialAssessmentStatus:
    CrsInput["educationCredentialAssessmentStatus"] | "";
  canadianExperienceYears: string;
  foreignExperienceYears: string;
  languageInputMode: LanguageInputMode;
  firstLanguageOverallClb: string;
  secondLanguageOverallClb: string;
  spouseLanguageOverallClb: string;
  firstLanguageSelfAssessment: LanguageSelfAssessmentLevel;
  secondLanguageSelfAssessment: LanguageSelfAssessmentLevel;
  spouseLanguageSelfAssessment: LanguageSelfAssessmentLevel;
  firstLanguageType: CrsInput["firstLanguageType"] | "";
  firstLanguageScores: AbilityStringScores;
  firstLanguageExamType: LanguageExamType;
  firstLanguageExamScores: AbilityStringScores;
  secondLanguageType: CrsInput["secondLanguageType"] | "";
  secondLanguageScores: AbilityStringScores;
  secondLanguageExamType: LanguageExamType;
  secondLanguageExamScores: AbilityStringScores;
  spouseEducationLevel: CrsInput["spouseEducationLevel"] | "";
  spouseLanguageScores: AbilityStringScores;
  spouseLanguageExamType: LanguageExamType;
  spouseLanguageExamScores: AbilityStringScores;
  spouseCanadianExperienceYears: string;
  hasTradeCertificate: boolean;
  hasValidJobOffer: boolean;
  hasProvincialNomination: boolean;
  hasSiblingInCanada: boolean;
  canadianStudyLevel: CrsInput["canadianStudyLevel"] | "";
  interestedInProvincialPrograms: boolean;
  preferredProvinces: ProvinceCode[];
  willingToLiveInRemoteAreas: boolean;
};

const STEP_FIELDS: Record<number, string[]> = {
  1: [
    "age",
    "professionMarketCategory",
    "maritalStatus",
    "spouseSituation",
    "spouseNonAccompanyingReason",
  ],
  2: ["educationLevel", "educationCredentialAssessmentStatus", "spouseEducationLevel"],
  3: [
    "firstLanguageType",
    "firstLanguageScores",
    "secondLanguageType",
    "secondLanguageScores",
    "spouseLanguageScores",
  ],
  4: [
    "canadianExperienceYears",
    "foreignExperienceYears",
    "spouseCanadianExperienceYears",
    "hasTradeCertificate",
    "hasValidJobOffer",
    "hasProvincialNomination",
    "hasSiblingInCanada",
    "canadianStudyLevel",
  ],
  5: [
    "interestedInProvincialPrograms",
    "preferredProvinces",
    "willingToLiveInRemoteAreas",
  ],
  6: [
    "age",
    "professionMarketCategory",
    "maritalStatus",
    "spouseSituation",
    "spouseNonAccompanyingReason",
    "educationLevel",
    "educationCredentialAssessmentStatus",
    "canadianExperienceYears",
    "foreignExperienceYears",
    "firstLanguageType",
    "firstLanguageScores",
    "secondLanguageType",
    "secondLanguageScores",
    "spouseEducationLevel",
    "spouseLanguageScores",
    "spouseCanadianExperienceYears",
    "hasTradeCertificate",
    "hasValidJobOffer",
    "hasProvincialNomination",
    "hasSiblingInCanada",
    "canadianStudyLevel",
    "interestedInProvincialPrograms",
    "preferredProvinces",
    "willingToLiveInRemoteAreas",
  ],
};

const INITIAL_FORM: FormState = {
  age: "",
  professionMarketCategory: "",
  maritalStatus: "",
  spouseSituation: "",
  spouseNonAccompanyingReason: "",
  educationLevel: "",
  educationCredentialAssessmentStatus: "",
  canadianExperienceYears: "0",
  foreignExperienceYears: "0",
  languageInputMode: "self_assessment",
  firstLanguageOverallClb: "4",
  secondLanguageOverallClb: "0",
  spouseLanguageOverallClb: "0",
  firstLanguageSelfAssessment: "starter",
  secondLanguageSelfAssessment: "not_provided",
  spouseLanguageSelfAssessment: "not_provided",
  firstLanguageType: "english",
  firstLanguageScores: { speaking: "4", listening: "4", reading: "4", writing: "4" },
  firstLanguageExamType: "ielts_general",
  firstLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
  secondLanguageType: "none",
  secondLanguageScores: { ...DEFAULT_ABILITY_STRINGS },
  secondLanguageExamType: "ielts_general",
  secondLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
  spouseEducationLevel: "less_than_secondary",
  spouseLanguageScores: { ...DEFAULT_ABILITY_STRINGS },
  spouseLanguageExamType: "ielts_general",
  spouseLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
  spouseCanadianExperienceYears: "0",
  hasTradeCertificate: false,
  hasValidJobOffer: false,
  hasProvincialNomination: false,
  hasSiblingInCanada: false,
  canadianStudyLevel: "none",
  interestedInProvincialPrograms: true,
  preferredProvinces: [],
  willingToLiveInRemoteAreas: false,
};

const FIELD_LABELS: Record<string, string> = {
  age: "Age",
  professionMarketCategory: "Profession area",
  maritalStatus: "Marital status",
  spouseSituation: "Spouse accompanying status",
  spouseNonAccompanyingReason: "Spouse non-accompanying reason",
  educationLevel: "Highest education",
  educationCredentialAssessmentStatus: "Education credential assessment status",
  canadianExperienceYears: "Canadian work experience",
  foreignExperienceYears: "Foreign work experience",
  firstLanguageType: "First official language",
  secondLanguageType: "Second official language",
  "firstLanguageScores.speaking": "First language speaking",
  "firstLanguageScores.listening": "First language listening",
  "firstLanguageScores.reading": "First language reading",
  "firstLanguageScores.writing": "First language writing",
  "secondLanguageScores.speaking": "Second language speaking",
  "secondLanguageScores.listening": "Second language listening",
  "secondLanguageScores.reading": "Second language reading",
  "secondLanguageScores.writing": "Second language writing",
  spouseEducationLevel: "Spouse education",
  spouseCanadianExperienceYears: "Spouse Canadian work experience",
  "spouseLanguageScores.speaking": "Spouse language speaking",
  "spouseLanguageScores.listening": "Spouse language listening",
  "spouseLanguageScores.reading": "Spouse language reading",
  "spouseLanguageScores.writing": "Spouse language writing",
  hasTradeCertificate: "Trade certificate",
  hasValidJobOffer: "Valid arranged employment",
  hasProvincialNomination: "Provincial nomination",
  hasSiblingInCanada: "Sibling in Canada",
  canadianStudyLevel: "Canadian study history",
  interestedInProvincialPrograms: "Provincial program signals",
  preferredProvinces: "Preferred provinces",
  willingToLiveInRemoteAreas: "Remote/rural willingness",
};

const EDUCATION_OPTIONS: Array<{ value: EducationLevel; label: string }> = [
  { value: "less_than_secondary", label: "Less than secondary" },
  { value: "secondary", label: "Secondary school" },
  { value: "one_year_post_secondary", label: "1-year post-secondary" },
  { value: "two_year_post_secondary", label: "2-year post-secondary" },
  { value: "bachelors_or_three_year", label: "Bachelor's or 3+ year credential" },
  { value: "two_or_more_credentials", label: "Two or more credentials" },
  { value: "masters_or_professional", label: "Master's or professional degree" },
  { value: "doctoral", label: "Doctoral degree" },
];

const MARITAL_STATUS_LABELS: Record<CrsInput["maritalStatus"], string> = {
  single: "Single",
  married: "Married / common-law",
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

const PROFESSION_MARKET_OPTIONS: Array<{
  value: ProfessionMarketCategory;
  label: string;
}> = [
  { value: "healthcare_social_services", label: "Healthcare and social services" },
  { value: "stem", label: "STEM (science, technology, engineering, math)" },
  { value: "trades", label: "Trades" },
  { value: "agriculture_agri_food", label: "Agriculture and agri-food" },
  { value: "education", label: "Education" },
  { value: "other_or_not_sure", label: "Other / not sure" },
];

const PROFESSION_MARKET_LABELS: Record<ProfessionMarketCategory, string> =
  PROFESSION_MARKET_OPTIONS.reduce(
    (acc, option) => {
      acc[option.value] = option.label;
      return acc;
    },
    {} as Record<ProfessionMarketCategory, string>,
  );

const EDUCATION_LABELS: Record<EducationLevel, string> = EDUCATION_OPTIONS.reduce(
  (acc, option) => {
    acc[option.value] = option.label;
    return acc;
  },
  {} as Record<EducationLevel, string>,
);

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

type TierUiConfig = {
  label: string;
  panelClassName: string;
  badgeClassName: string;
  rowClassName: string;
  dotClassName: string;
};

type BasicAssessmentCopy = {
  title: string;
  summary: string;
};

type ReviewField = {
  label: string;
  value: string;
};

type ReviewSectionCardProps = {
  title: string;
  subtitle?: string;
  editStep: number;
  editLabel: string;
  fields: ReviewField[];
  onEdit: (step: number) => void;
};

type SaveFeedback = {
  tone: "success" | "error" | "info";
  message: string;
};

type CheckoutApiResponse =
  | {
      ok: true;
      checkoutSessionId: string;
      checkoutUrl: string;
    }
  | {
      ok: false;
      error?: string;
    };

function toNumber(value: string): number {
  return Number(value);
}

function toNumberOrZero(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toAbilityScores(scores: AbilityStringScores): AbilityScores {
  return {
    speaking: toNumber(scores.speaking),
    listening: toNumber(scores.listening),
    reading: toNumber(scores.reading),
    writing: toNumber(scores.writing),
  };
}

function toNullableNumber(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toNullableAbilityScores(scores: AbilityStringScores): NullableAbilityScores {
  return {
    speaking: toNullableNumber(scores.speaking),
    listening: toNullableNumber(scores.listening),
    reading: toNullableNumber(scores.reading),
    writing: toNullableNumber(scores.writing),
  };
}

function inferLanguageTypeFromExam(examType: LanguageExamType): "english" | "french" {
  return examType === "tef_canada" || examType === "tcf_canada" ? "french" : "english";
}

function toUniformAbilityStrings(value: string): AbilityStringScores {
  return {
    speaking: value,
    listening: value,
    reading: value,
    writing: value,
  };
}

function abilityStringsEqual(a: AbilityStringScores, b: AbilityStringScores): boolean {
  return (
    a.speaking === b.speaking &&
    a.listening === b.listening &&
    a.reading === b.reading &&
    a.writing === b.writing
  );
}

function normalizeClbValue(raw: string): string {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return "0";
  }
  if (parsed >= 10) {
    return "10";
  }
  return String(Math.floor(parsed));
}

function normalizeWizardMode(value: unknown): WizardMode | null {
  return value === "basic" || value === "advanced" ? value : null;
}

function applyBasicAssumptions(form: FormState): FormState {
  const next: FormState = {
    ...form,
    maritalStatus: "single",
    spouseSituation: "none",
    spouseNonAccompanyingReason: "",
    spouseEducationLevel: "less_than_secondary",
    spouseCanadianExperienceYears: "0",
    spouseLanguageScores: { ...DEFAULT_ABILITY_STRINGS },
    spouseLanguageOverallClb: "0",
    spouseLanguageSelfAssessment: "not_provided",
    spouseLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
    educationCredentialAssessmentStatus: "no_valid_eca_or_pending",
    hasProvincialNomination: false,
  };

  return next;
}

function toPayload(form: FormState, includeSpouseLanguage: boolean): CrsInput {
  const firstLanguageSource =
    form.languageInputMode === "exam"
      ? "exam"
      : form.languageInputMode === "benchmark"
        ? "benchmark"
        : "self_assessment";
  const secondLanguageSource =
    form.secondLanguageType === "none"
      ? "not_provided"
      : form.languageInputMode === "exam"
        ? "exam"
        : form.languageInputMode === "benchmark"
          ? "benchmark"
          : "self_assessment";
  const spouseLanguageSource =
    !includeSpouseLanguage
      ? "not_provided"
      : form.languageInputMode === "exam"
        ? "exam"
        : form.languageInputMode === "benchmark"
          ? "benchmark"
          : "self_assessment";

  return {
    age: toNumber(form.age),
    professionMarketCategory:
      form.professionMarketCategory as CrsInput["professionMarketCategory"],
    maritalStatus: form.maritalStatus as CrsInput["maritalStatus"],
    spouseSituation: form.spouseSituation as CrsInput["spouseSituation"],
    educationLevel: form.educationLevel as CrsInput["educationLevel"],
    educationCredentialAssessmentStatus:
      form.educationCredentialAssessmentStatus as CrsInput["educationCredentialAssessmentStatus"],
    canadianExperienceYears: toNumber(form.canadianExperienceYears),
    foreignExperienceYears: toNumber(form.foreignExperienceYears),
    firstLanguageType: form.firstLanguageType as CrsInput["firstLanguageType"],
    firstLanguageScores: toAbilityScores(form.firstLanguageScores),
    secondLanguageType: form.secondLanguageType as CrsInput["secondLanguageType"],
    secondLanguageScores: toAbilityScores(form.secondLanguageScores),
    spouseEducationLevel: form.spouseEducationLevel as CrsInput["spouseEducationLevel"],
    spouseLanguageScores: toAbilityScores(form.spouseLanguageScores),
    spouseCanadianExperienceYears: toNumber(form.spouseCanadianExperienceYears),
    hasTradeCertificate: form.hasTradeCertificate,
    hasValidJobOffer: form.hasValidJobOffer,
    hasProvincialNomination: form.hasProvincialNomination,
    hasSiblingInCanada: form.hasSiblingInCanada,
    canadianStudyLevel: form.canadianStudyLevel as CrsInput["canadianStudyLevel"],
    interestedInProvincialPrograms: form.interestedInProvincialPrograms,
    preferredProvinces: form.preferredProvinces,
    willingToLiveInRemoteAreas: form.willingToLiveInRemoteAreas,
    languageInputEvidence: {
      inputMode: form.languageInputMode,
      firstLanguage: {
        languageType: form.firstLanguageType as CrsInput["firstLanguageType"],
        source: firstLanguageSource,
        selfAssessmentLevel:
          form.languageInputMode === "self_assessment" ? form.firstLanguageSelfAssessment : null,
        overallClb: toNumberOrZero(form.firstLanguageOverallClb),
        exam:
          form.languageInputMode === "exam"
            ? {
                examType: form.firstLanguageExamType,
                rawScores: toNullableAbilityScores(form.firstLanguageExamScores),
                convertedClbScores: toAbilityScores(form.firstLanguageScores),
              }
            : null,
      },
      secondLanguage: {
        languageType:
          form.secondLanguageType === "none"
            ? "none"
            : form.secondLanguageType === "french"
              ? "french"
              : "english",
        source: secondLanguageSource,
        selfAssessmentLevel:
          form.secondLanguageType === "none" || form.languageInputMode !== "self_assessment"
            ? null
            : form.secondLanguageSelfAssessment,
        overallClb:
          form.secondLanguageType === "none" ? 0 : toNumberOrZero(form.secondLanguageOverallClb),
        exam:
          form.secondLanguageType === "none" || form.languageInputMode !== "exam"
            ? null
            : {
                examType: form.secondLanguageExamType,
                rawScores: toNullableAbilityScores(form.secondLanguageExamScores),
                convertedClbScores: toAbilityScores(form.secondLanguageScores),
              },
      },
      spouseLanguage: {
        languageType:
          !includeSpouseLanguage || form.languageInputMode !== "exam"
            ? "none"
            : inferLanguageTypeFromExam(form.spouseLanguageExamType),
        source: spouseLanguageSource,
        selfAssessmentLevel:
          !includeSpouseLanguage || form.languageInputMode !== "self_assessment"
            ? null
            : form.spouseLanguageSelfAssessment,
        overallClb: includeSpouseLanguage ? toNumberOrZero(form.spouseLanguageOverallClb) : 0,
        exam:
          !includeSpouseLanguage || form.languageInputMode !== "exam"
            ? null
            : {
                examType: form.spouseLanguageExamType,
                rawScores: toNullableAbilityScores(form.spouseLanguageExamScores),
                convertedClbScores: toAbilityScores(form.spouseLanguageScores),
              },
      },
    },
  };
}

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

function isErrorInStep(errorField: string, stepFields: string[]): boolean {
  return stepFields.some(
    (field) =>
      errorField === field ||
      errorField.startsWith(`${field}.`) ||
      field.startsWith(`${errorField}.`),
  );
}

function getClientOnlyErrors(form: FormState): Record<string, string> {
  const errors: Record<string, string> = {};

  const isMarried = form.maritalStatus === "married";
  const isNonAccompanying = form.spouseSituation === "non_accompanying_or_citizen_or_pr";

  if (isMarried && isNonAccompanying && form.spouseNonAccompanyingReason === "") {
    errors.spouseNonAccompanyingReason =
      "Please specify whether your spouse is not accompanying or is already a citizen/permanent resident (PR).";
  }

  return errors;
}

function focusFirstError(
  errors: Record<string, string>,
  stepFields: string[],
): void {
  if (typeof document === "undefined") {
    return;
  }

  const orderedStepKeys = stepFields.flatMap((stepField) =>
    Object.keys(errors).filter((key) => isErrorInStep(key, [stepField])),
  );
  const keys = [...new Set([...orderedStepKeys, ...Object.keys(errors)])];
  const firstKey = keys[0];
  if (!firstKey) {
    return;
  }

  const target = document.querySelector<HTMLElement>(`[data-field="${firstKey}"]`);
  if (!target) {
    return;
  }

  target.scrollIntoView({ behavior: "smooth", block: "center" });
  target.focus();
}

function getFieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? field;
}

function getLanguageInputModeLabel(mode: LanguageInputMode): string {
  if (mode === "self_assessment") {
    return "Self-assessment";
  }
  if (mode === "exam") {
    return "Official exam scores (auto-convert)";
  }
  return "Single CLB/NCLC level";
}

function getEducationLevelLabel(level: FormState["educationLevel"]): string {
  if (!level) {
    return "-";
  }
  return EDUCATION_LABELS[level] ?? level;
}

function getProfessionMarketLabel(value: FormState["professionMarketCategory"]): string {
  if (!value) {
    return "-";
  }
  return PROFESSION_MARKET_LABELS[value] ?? value;
}

function getProvincePreferenceSummary(preferredProvinces: ProvinceCode[]): string {
  if (preferredProvinces.length === 0) {
    return "None selected";
  }

  return preferredProvinces
    .map((code) => PROVINCE_OPTIONS.find((option) => option.code === code)?.label ?? code)
    .join(", ");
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

function normalizeCrsResult(result: CrsResult): CrsResult {
  if (result.provincialSignals) {
    return result;
  }

  return {
    ...result,
    provincialSignals: buildEmptyProvincialSignalsResult(),
  };
}

function formatAbilityScores(scores: AbilityStringScores): string {
  return [scores.speaking, scores.listening, scores.reading, scores.writing].join(" / ");
}

function formatExamAbilityScores(scores: AbilityStringScores): string {
  return [
    scores.speaking || "-",
    scores.listening || "-",
    scores.reading || "-",
    scores.writing || "-",
  ].join(" / ");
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

function getTierUiConfig(tier: CrsResult["competitivenessTier"]): TierUiConfig {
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

function getBasicAssessmentCopy(tier: CrsResult["competitivenessTier"]): BasicAssessmentCopy {
  if (tier === "high") {
    return {
      title: "Strong starting profile",
      summary:
        "Your current profile appears competitive in this first assessment.",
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

function buildSaveIntentRedirectPath(): string {
  if (typeof window === "undefined") {
    return "/";
  }
  const params = new URLSearchParams(window.location.search);
  params.set("saveProfile", "1");
  const query = params.toString();
  return `${window.location.pathname}${query ? `?${query}` : ""}`;
}

function clearSaveIntentFromUrl(): void {
  if (typeof window === "undefined") {
    return;
  }
  const params = new URLSearchParams(window.location.search);
  if (!params.has("saveProfile")) {
    return;
  }
  params.delete("saveProfile");
  const query = params.toString();
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}`;
  window.history.replaceState(null, "", nextUrl);
}

function buildIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function ReviewSectionCard({
  title,
  subtitle,
  editStep,
  editLabel,
  fields,
  onEdit,
}: ReviewSectionCardProps) {
  return (
    <article className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-zinc-800">{title}</p>
          {subtitle && <p className="mt-0.5 text-xs text-zinc-500">{subtitle}</p>}
        </div>
        <Button
          type="button"
          onClick={() => onEdit(editStep)}
          variant="outline"
          size="sm"
          className="rounded-lg"
        >
          {editLabel}
        </Button>
      </div>
      <dl className="mt-3 grid gap-2 text-sm text-zinc-700">
        {fields.map((field) => (
          <div key={`${title}-${field.label}`} className="grid grid-cols-[auto_1fr] gap-2">
            <dt className="font-medium">{field.label}:</dt>
            <dd>{field.value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

type BooleanChoiceFieldProps = {
  label: string;
  fieldKey: string;
  value: boolean;
  onChange: (next: boolean) => void;
  helperText?: string;
  impactText?: string;
};

function BooleanChoiceField({
  label,
  fieldKey,
  value,
  onChange,
  helperText,
  impactText,
}: BooleanChoiceFieldProps) {
  return (
    <fieldset className="rounded-lg border border-zinc-200 bg-white p-3">
      <legend className="px-1 text-sm font-medium text-zinc-700">{label}</legend>
      {(impactText || helperText) && (
        <p className="mb-2 text-xs text-zinc-500">
          {impactText && <span className="font-semibold text-zinc-600">{impactText}</span>}
          {impactText && helperText ? " " : ""}
          {helperText}
        </p>
      )}
      <RadioGroup
        data-field={fieldKey}
        value={value ? "yes" : "no"}
        onValueChange={(next) => onChange(next === "yes")}
        className="grid grid-cols-2 gap-2"
      >
        <Label
          htmlFor={`${fieldKey}-yes`}
          className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-700"
        >
          <RadioGroupItem id={`${fieldKey}-yes`} value="yes" />
          Yes
        </Label>
        <Label
          htmlFor={`${fieldKey}-no`}
          className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-700"
        >
          <RadioGroupItem id={`${fieldKey}-no`} value="no" />
          No
        </Label>
      </RadioGroup>
    </fieldset>
  );
}

type AbilityBlockProps = {
  title: string;
  scores: AbilityStringScores;
  onChange: (ability: keyof AbilityStringScores, value: string) => void;
  errorByField: Record<string, string>;
  fieldPrefix: string;
  disabled?: boolean;
  helperText?: string;
  inputSuffix?: string;
  min?: number;
  max?: number;
  step?: number;
};

function AbilityBlock({
  title,
  scores,
  onChange,
  errorByField,
  fieldPrefix,
  disabled,
  helperText,
  inputSuffix = "benchmark level 0-10",
  min = 0,
  max = 10,
  step = 1,
}: AbilityBlockProps) {
  const abilities: Array<keyof AbilityStringScores> = [
    "speaking",
    "listening",
    "reading",
    "writing",
  ];

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
      <p className="text-sm font-semibold text-zinc-800">{title}</p>
      {helperText && <p className="text-xs text-zinc-500">{helperText}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {abilities.map((ability) => {
          const fieldName = `${fieldPrefix}.${ability}`;
          return (
            <Label key={fieldName} className="flex flex-col gap-2 text-sm text-zinc-700">
              {ability[0].toUpperCase() + ability.slice(1)} ({inputSuffix})
              <Input
                type="number"
                min={min}
                max={max}
                step={step}
                data-field={fieldName}
                value={scores[ability]}
                disabled={disabled}
                onChange={(event) => onChange(ability, event.target.value)}
                className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring disabled:cursor-not-allowed disabled:bg-zinc-100"
              />
              {errorByField[fieldName] && (
                <span className="text-xs text-red-700">{errorByField[fieldName]}</span>
              )}
            </Label>
          );
        })}
      </div>
    </div>
  );
}

function StepGuidancePanel({ step, wizardMode }: { step: number; wizardMode: WizardMode }) {
  const guidance =
    wizardMode === "basic" && BASIC_STEP_GUIDANCE_OVERRIDES[step]
      ? BASIC_STEP_GUIDANCE_OVERRIDES[step]
      : STEP_GUIDANCE[step];

  if (!guidance) {
    return null;
  }

  return (
    <div className="mb-6 rounded-xl border border-zinc-200 bg-zinc-50/80 p-4">
      <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
        <Lightbulb className="h-3.5 w-3.5" />
        {guidance.label}
      </p>
      <p className="mt-1 text-sm font-semibold text-zinc-900">{guidance.title}</p>
      <p className="mt-1 text-sm text-zinc-600">{guidance.description}</p>
      <p className="mt-2 flex items-start gap-1.5 text-xs text-zinc-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>{guidance.tip}</span>
      </p>
    </div>
  );
}

export function CrsSimulator() {
  const [step, setStep] = useState(1);
  const [wizardMode, setWizardMode] = useState<WizardMode>("basic");
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [result, setResult] = useState<CrsResult | null>(null);
  const [lastCalculatedWizardMode, setLastCalculatedWizardMode] = useState<WizardMode | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [errorByField, setErrorByField] = useState<Record<string, string>>({});
  const [lastCalculatedPayloadSignature, setLastCalculatedPayloadSignature] = useState<
    string | null
  >(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [showGuidance, setShowGuidance] = useState(false);
  const [showSpouseEducationDetails, setShowSpouseEducationDetails] = useState(false);
  const [showSpouseLanguageDetails, setShowSpouseLanguageDetails] = useState(false);
  const [showSpouseExperienceDetails, setShowSpouseExperienceDetails] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isEcaMeaningOpen, setIsEcaMeaningOpen] = useState(false);
  const [isDetailedScoringOpen, setIsDetailedScoringOpen] = useState(false);
  const [isProvincialSignalsOpen, setIsProvincialSignalsOpen] = useState(false);
  const [expandedProvinceCode, setExpandedProvinceCode] = useState<ProvinceCode | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isProfileTitleModalOpen, setIsProfileTitleModalOpen] = useState(false);
  const [profileSaveLabel, setProfileSaveLabel] = useState("");
  const [profileSaveLabelDraft, setProfileSaveLabelDraft] = useState("");
  const [saveFeedback, setSaveFeedback] = useState<SaveFeedback | null>(null);
  const [lastSavedProfileId, setLastSavedProfileId] = useState<string | null>(null);
  const [isRequestingDetailedAnalysis, setIsRequestingDetailedAnalysis] = useState(false);
  const [detailedAnalysisError, setDetailedAnalysisError] = useState("");
  const [pendingManualResultScroll, setPendingManualResultScroll] = useState(false);
  const pendingSaveIdempotencyKeyRef = useRef<string | null>(null);
  const autoRefreshTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resultSectionRef = useRef<HTMLElement | null>(null);
  const profileSaveLabelInputRef = useRef<HTMLInputElement | null>(null);
  const calculateRef = useRef<(trigger?: "manual" | "auto") => Promise<void>>(async () => {});
  const hasTrackedBasicStartRef = useRef(false);
  const hasTrackedProvincialSignalsViewRef = useRef<string | null>(null);
  const { data: authSession, status: authStatus } = useSession();
  const authUser = authSession?.user;
  const isSessionLoading = authStatus === "loading";
  const sessionUser = useMemo(
    () =>
      authUser
        ? {
            id: authUser.id,
            email: authUser.email ?? "",
          }
        : null,
    [authUser],
  );
  const isBasicWizardMode = wizardMode === "basic";
  const currentTotalSteps = isBasicWizardMode ? BASIC_TOTAL_STEPS : ADVANCED_TOTAL_STEPS;
  const effectiveForm = useMemo(
    () => (wizardMode === "basic" ? applyBasicAssumptions(form) : form),
    [wizardMode, form],
  );
  const includeSpouseLanguageForPayload = isBasicWizardMode
    ? false
    : showSpouseLanguageDetails;
  const reviewForm = effectiveForm;
  const isSelfAssessmentMode = form.languageInputMode === "self_assessment";
  const isSingleClbMode = form.languageInputMode === "benchmark";
  const isExamInputMode = form.languageInputMode === "exam";
  const isReviewExamInputMode = reviewForm.languageInputMode === "exam";
  const normalizedProfileSaveLabel = profileSaveLabel.trim().replace(/\s+/g, " ");
  const hasCustomProfileSaveLabel = normalizedProfileSaveLabel.length > 0;
  const suggestedProfileLabel = result
    ? buildAutoProfileLabel({
        assessmentMode: lastCalculatedWizardMode === "basic" ? "basic" : "advanced",
        result,
      })
    : "";
  const normalizedProfileSaveLabelDraft = profileSaveLabelDraft.trim().replace(/\s+/g, " ");
  const hasCustomProfileSaveLabelDraft = normalizedProfileSaveLabelDraft.length > 0;
  const firstLanguageNormalized = form.firstLanguageType === "french" ? "french" : "english";
  const secondLanguageNormalized = form.secondLanguageType === "french" ? "french" : "english";
  const firstLanguageExamOptions = getExamTypeOptionsForLanguage(firstLanguageNormalized);
  const secondLanguageExamOptions = getExamTypeOptionsForLanguage(secondLanguageNormalized);
  const firstLanguageExamConfig = getExamInputConfig(form.firstLanguageExamType);
  const secondLanguageExamConfig = getExamInputConfig(form.secondLanguageExamType);
  const spouseLanguageExamConfig = getExamInputConfig(form.spouseLanguageExamType);
  const spouseIsAccompanying =
    reviewForm.maritalStatus === "married" &&
    reviewForm.spouseSituation === "accompanying";
  const hasNonDefaultSpouseEducationDetails =
    reviewForm.spouseEducationLevel !== "less_than_secondary";
  const hasNonDefaultSpouseLanguageDetails =
    reviewForm.spouseLanguageScores.speaking !== "0" ||
    reviewForm.spouseLanguageScores.listening !== "0" ||
    reviewForm.spouseLanguageScores.reading !== "0" ||
    reviewForm.spouseLanguageScores.writing !== "0";
  const hasNonDefaultSpouseExperienceDetails =
    reviewForm.spouseCanadianExperienceYears !== "0";
  const spouseSituationLabel =
    reviewForm.spouseSituation === "accompanying"
      ? "Accompanying"
      : reviewForm.spouseSituation === "non_accompanying_or_citizen_or_pr"
        ? "Not accompanying / citizen / permanent resident (PR)"
        : reviewForm.spouseSituation === "none"
          ? "Not applicable (single)"
          : "-";
  const educationCredentialAssessmentStatusLabel =
    reviewForm.educationCredentialAssessmentStatus === "not_required"
      ? "Not required (credential completed in Canada)"
      : reviewForm.educationCredentialAssessmentStatus === "has_valid_eca"
        ? "Valid foreign-education assessment available (ECA)"
        : reviewForm.educationCredentialAssessmentStatus === "no_valid_eca_or_pending"
          ? "No valid foreign-education assessment yet / in progress (ECA)"
          : "-";
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          wizardMode?: WizardMode;
          form?: Partial<FormState>;
          result?: CrsResult | null;
          lastCalculatedWizardMode?: WizardMode | null;
          lastCalculatedPayloadSignature?: string;
          profileSaveLabel?: string;
        };
        const storedWizardMode = normalizeWizardMode(parsed.wizardMode);
        if (storedWizardMode) {
          setWizardMode(storedWizardMode);
        }
        if (parsed.form) {
          setForm((prev) => ({ ...prev, ...parsed.form }));
        }
        if (parsed.result) {
          setResult(normalizeCrsResult(parsed.result));
        }
        const storedCalculatedMode = normalizeWizardMode(parsed.lastCalculatedWizardMode);
        if (storedCalculatedMode) {
          setLastCalculatedWizardMode(storedCalculatedMode);
        }
        if (typeof parsed.lastCalculatedPayloadSignature === "string") {
          setLastCalculatedPayloadSignature(parsed.lastCalculatedPayloadSignature);
        }
        if (typeof parsed.profileSaveLabel === "string") {
          setProfileSaveLabel(parsed.profileSaveLabel);
        }
      }
    } catch {
      // Ignore invalid local state.
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated || isSessionLoading || !sessionUser || !result || saveFeedback) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get("saveProfile") !== "1") {
      return;
    }
    setSaveFeedback({
      tone: "info",
      message: "Signed in. Your CRS result is ready to save.",
    });
  }, [isHydrated, isSessionLoading, sessionUser, result, saveFeedback]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        wizardMode,
        form,
        result,
        lastCalculatedWizardMode,
        lastCalculatedPayloadSignature,
        profileSaveLabel,
      }),
    );
  }, [
    wizardMode,
    form,
    result,
    isHydrated,
    lastCalculatedWizardMode,
    lastCalculatedPayloadSignature,
    profileSaveLabel,
  ]);

  useEffect(() => {
    if (!isHydrated || wizardMode !== "basic" || hasTrackedBasicStartRef.current) {
      return;
    }
    hasTrackedBasicStartRef.current = true;
    trackEvent("wizard_basic_started", {
      entry: "default",
      stepId: step,
    });
  }, [isHydrated, wizardMode, step]);

  useEffect(() => {
    if (!isProfileTitleModalOpen) {
      return;
    }

    setProfileSaveLabelDraft(profileSaveLabel);
  }, [isProfileTitleModalOpen, profileSaveLabel]);

  useEffect(() => {
    if (!isProfileTitleModalOpen) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      profileSaveLabelInputRef.current?.focus();
      profileSaveLabelInputRef.current?.select();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [isProfileTitleModalOpen]);

  useEffect(() => {
    if (!isProfileTitleModalOpen) {
      return;
    }

    function handleEscapeKey(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }

      setIsProfileTitleModalOpen(false);
    }

    window.addEventListener("keydown", handleEscapeKey);
    return () => {
      window.removeEventListener("keydown", handleEscapeKey);
    };
  }, [isProfileTitleModalOpen]);

  useEffect(() => {
    if (step > currentTotalSteps) {
      setStep(currentTotalSteps);
    }
  }, [step, currentTotalSteps]);

  useEffect(() => {
    setForm((prev) => {
      if (prev.maritalStatus === "single") {
        const spouseAlreadyReset =
          prev.spouseSituation === "none" &&
          prev.spouseNonAccompanyingReason === "" &&
          prev.spouseEducationLevel === "less_than_secondary" &&
          prev.spouseCanadianExperienceYears === "0" &&
          prev.spouseLanguageScores.speaking === "0" &&
          prev.spouseLanguageScores.listening === "0" &&
          prev.spouseLanguageScores.reading === "0" &&
          prev.spouseLanguageScores.writing === "0" &&
          prev.spouseLanguageOverallClb === "0" &&
          prev.spouseLanguageSelfAssessment === "not_provided" &&
          prev.spouseLanguageExamScores.speaking === "" &&
          prev.spouseLanguageExamScores.listening === "" &&
          prev.spouseLanguageExamScores.reading === "" &&
          prev.spouseLanguageExamScores.writing === "";

        if (spouseAlreadyReset) {
          return prev;
        }

        return {
          ...prev,
          spouseSituation: "none",
          spouseNonAccompanyingReason: "",
          spouseEducationLevel: "less_than_secondary",
          spouseCanadianExperienceYears: "0",
          spouseLanguageScores: { ...DEFAULT_ABILITY_STRINGS },
          spouseLanguageOverallClb: "0",
          spouseLanguageSelfAssessment: "not_provided",
          spouseLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
        };
      }

      if (prev.maritalStatus === "married" && prev.spouseSituation === "") {
        return {
          ...prev,
          spouseSituation: "non_accompanying_or_citizen_or_pr",
          spouseNonAccompanyingReason: "not_accompanying",
        };
      }

      if (prev.spouseSituation === "accompanying" && prev.spouseNonAccompanyingReason !== "") {
        return { ...prev, spouseNonAccompanyingReason: "" };
      }

      if (
        prev.maritalStatus === "married" &&
        prev.spouseSituation === "non_accompanying_or_citizen_or_pr" &&
        prev.spouseNonAccompanyingReason === ""
      ) {
        return { ...prev, spouseNonAccompanyingReason: "not_accompanying" };
      }

      return prev;
    });
  }, [form.maritalStatus, form.spouseSituation]);

  useEffect(() => {
    setForm((prev) => {
      if (prev.secondLanguageType !== "none") {
        return prev;
      }

      const secondLanguageAlreadyReset =
        prev.secondLanguageScores.speaking === "0" &&
        prev.secondLanguageScores.listening === "0" &&
        prev.secondLanguageScores.reading === "0" &&
        prev.secondLanguageScores.writing === "0";

      if (secondLanguageAlreadyReset) {
        return prev;
      }

      return {
        ...prev,
        secondLanguageScores: { ...DEFAULT_ABILITY_STRINGS },
        secondLanguageOverallClb: "0",
        secondLanguageSelfAssessment: "not_provided",
        secondLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
      };
    });
  }, [form.secondLanguageType]);

  useEffect(() => {
    setForm((prev) => {
      if (
        prev.secondLanguageType === "none" ||
        prev.firstLanguageType === "" ||
        prev.secondLanguageType !== prev.firstLanguageType
      ) {
        return prev;
      }

      return {
        ...prev,
        secondLanguageType: "none",
        secondLanguageScores: { ...DEFAULT_ABILITY_STRINGS },
        secondLanguageOverallClb: "0",
        secondLanguageSelfAssessment: "not_provided",
        secondLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
      };
    });
  }, [form.firstLanguageType, form.secondLanguageType]);

  useEffect(() => {
    setForm((prev) => {
      let changed = false;
      let next = prev;

      const firstLanguage = prev.firstLanguageType === "french" ? "french" : "english";
      if (!isExamTypeCompatibleWithLanguage(prev.firstLanguageExamType, firstLanguage)) {
        next = {
          ...next,
          firstLanguageExamType: defaultExamTypeForLanguage(firstLanguage),
          firstLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
        };
        changed = true;
      }

      if (prev.secondLanguageType !== "none") {
        const secondLanguage = prev.secondLanguageType === "french" ? "french" : "english";
        if (!isExamTypeCompatibleWithLanguage(prev.secondLanguageExamType, secondLanguage)) {
          next = {
            ...next,
            secondLanguageExamType: defaultExamTypeForLanguage(secondLanguage),
            secondLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
          };
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  }, [form.firstLanguageType, form.secondLanguageType]);

  useEffect(() => {
    if (form.languageInputMode === "exam") {
      return;
    }

    setForm((prev) => {
      let next = prev;
      let changed = false;

      if (prev.languageInputMode === "self_assessment") {
        const firstClb = String(clbFromSelfAssessment(prev.firstLanguageSelfAssessment));
        const firstScores = toUniformAbilityStrings(firstClb);
        if (
          prev.firstLanguageOverallClb !== firstClb ||
          !abilityStringsEqual(prev.firstLanguageScores, firstScores)
        ) {
          next = {
            ...next,
            firstLanguageOverallClb: firstClb,
            firstLanguageScores: firstScores,
          };
          changed = true;
        }

        if (prev.secondLanguageType !== "none") {
          const secondClb = String(clbFromSelfAssessment(prev.secondLanguageSelfAssessment));
          const secondScores = toUniformAbilityStrings(secondClb);
          if (
            prev.secondLanguageOverallClb !== secondClb ||
            !abilityStringsEqual(prev.secondLanguageScores, secondScores)
          ) {
            next = {
              ...next,
              secondLanguageOverallClb: secondClb,
              secondLanguageScores: secondScores,
            };
            changed = true;
          }
        }
      }

      if (prev.languageInputMode === "benchmark") {
        const firstScores = toUniformAbilityStrings(prev.firstLanguageOverallClb);
        if (!abilityStringsEqual(prev.firstLanguageScores, firstScores)) {
          next = {
            ...next,
            firstLanguageScores: firstScores,
          };
          changed = true;
        }

        if (prev.secondLanguageType !== "none") {
          const secondScores = toUniformAbilityStrings(prev.secondLanguageOverallClb);
          if (!abilityStringsEqual(prev.secondLanguageScores, secondScores)) {
            next = {
              ...next,
              secondLanguageScores: secondScores,
            };
            changed = true;
          }
        }
      }

      return changed ? next : prev;
    });
  }, [
    form.languageInputMode,
    form.firstLanguageSelfAssessment,
    form.secondLanguageSelfAssessment,
    form.firstLanguageOverallClb,
    form.secondLanguageOverallClb,
    form.secondLanguageType,
  ]);

  useEffect(() => {
    setForm((prev) => {
      const nextFirstOverall = normalizeClbValue(prev.firstLanguageOverallClb);
      const nextSecondOverall = normalizeClbValue(prev.secondLanguageOverallClb);
      const nextSpouseOverall = normalizeClbValue(prev.spouseLanguageOverallClb);
      const nextFirstScores = {
        speaking: normalizeClbValue(prev.firstLanguageScores.speaking),
        listening: normalizeClbValue(prev.firstLanguageScores.listening),
        reading: normalizeClbValue(prev.firstLanguageScores.reading),
        writing: normalizeClbValue(prev.firstLanguageScores.writing),
      };
      const nextSecondScores = {
        speaking: normalizeClbValue(prev.secondLanguageScores.speaking),
        listening: normalizeClbValue(prev.secondLanguageScores.listening),
        reading: normalizeClbValue(prev.secondLanguageScores.reading),
        writing: normalizeClbValue(prev.secondLanguageScores.writing),
      };
      const nextSpouseScores = {
        speaking: normalizeClbValue(prev.spouseLanguageScores.speaking),
        listening: normalizeClbValue(prev.spouseLanguageScores.listening),
        reading: normalizeClbValue(prev.spouseLanguageScores.reading),
        writing: normalizeClbValue(prev.spouseLanguageScores.writing),
      };

      if (
        nextFirstOverall === prev.firstLanguageOverallClb &&
        nextSecondOverall === prev.secondLanguageOverallClb &&
        nextSpouseOverall === prev.spouseLanguageOverallClb &&
        abilityStringsEqual(nextFirstScores, prev.firstLanguageScores) &&
        abilityStringsEqual(nextSecondScores, prev.secondLanguageScores) &&
        abilityStringsEqual(nextSpouseScores, prev.spouseLanguageScores)
      ) {
        return prev;
      }

      return {
        ...prev,
        firstLanguageOverallClb: nextFirstOverall,
        secondLanguageOverallClb: nextSecondOverall,
        spouseLanguageOverallClb: nextSpouseOverall,
        firstLanguageScores: nextFirstScores,
        secondLanguageScores: nextSecondScores,
        spouseLanguageScores: nextSpouseScores,
      };
    });
  }, []);

  useEffect(() => {
    if (!spouseIsAccompanying) {
      setShowSpouseEducationDetails(false);
      setShowSpouseLanguageDetails(false);
      setShowSpouseExperienceDetails(false);
      return;
    }

    if (hasNonDefaultSpouseEducationDetails) {
      setShowSpouseEducationDetails(true);
    }

    if (hasNonDefaultSpouseLanguageDetails) {
      setShowSpouseLanguageDetails(true);
    }

    if (hasNonDefaultSpouseExperienceDetails) {
      setShowSpouseExperienceDetails(true);
    }
  }, [
    spouseIsAccompanying,
    hasNonDefaultSpouseEducationDetails,
    hasNonDefaultSpouseLanguageDetails,
    hasNonDefaultSpouseExperienceDetails,
  ]);

  const progressPercent = useMemo(
    () => (step / currentTotalSteps) * 100,
    [step, currentTotalSteps],
  );
  const currentStepTitle =
    (isBasicWizardMode ? BASIC_STEP_TITLES[step] : STEP_TITLES[step]) ?? STEP_TITLES[step];
  const currentPayloadSignature = useMemo(
    () => JSON.stringify(toPayload(effectiveForm, includeSpouseLanguageForPayload)),
    [effectiveForm, includeSpouseLanguageForPayload],
  );
  const isResultStale = Boolean(
    result &&
      (!lastCalculatedPayloadSignature ||
        lastCalculatedPayloadSignature !== currentPayloadSignature),
  );
  const groupedResultComponents = useMemo(() => {
    const grouped: Record<ResultGroupKey, CrsResult["components"]> = {
      core: [],
      spouse: [],
      transferability: [],
      additional: [],
      other: [],
    };

    if (!result) {
      return grouped;
    }

    for (const component of result.components) {
      grouped[getResultGroupFromRuleId(component.ruleId)].push(component);
    }

    return grouped;
  }, [result]);
  const isBasicAssessmentResult = Boolean(result && lastCalculatedWizardMode === "basic");
  const tierUiConfig = result ? getTierUiConfig(result.competitivenessTier) : null;
  const basicAssessmentCopy =
    result && isBasicAssessmentResult
      ? getBasicAssessmentCopy(result.competitivenessTier)
      : null;
  const shouldShowProvincialSignals = effectiveForm.interestedInProvincialPrograms;
  const detailedAnalysisCtaLabel = isRequestingDetailedAnalysis
    ? "Preparing checkout..."
    : "Request Detailed Likelihood Analysis";

  useEffect(() => {
    if (!result || !shouldShowProvincialSignals) {
      return;
    }

    const trackingKey = `${lastCalculatedPayloadSignature ?? "unknown"}:${result.provincialSignals.rulesetVersion}`;
    if (hasTrackedProvincialSignalsViewRef.current === trackingKey) {
      return;
    }

    hasTrackedProvincialSignalsViewRef.current = trackingKey;
    trackEvent("provincial_signals_viewed", {
      location: "wizard_result",
      rulesetVersion: result.provincialSignals.rulesetVersion,
      shownProvinceCount: result.provincialSignals.signals.length,
      remoteFilterApplied: result.provincialSignals.remoteFilterApplied,
    });
  }, [lastCalculatedPayloadSignature, result, shouldShowProvincialSignals]);

  useEffect(() => {
    if (shouldShowProvincialSignals) {
      return;
    }
    setIsProvincialSignalsOpen(false);
    setExpandedProvinceCode(null);
  }, [shouldShowProvincialSignals]);

  function switchWizardMode(nextMode: WizardMode) {
    if (nextMode === wizardMode) {
      return;
    }

    const previousMode = wizardMode;
    if (previousMode === "basic" && nextMode === "advanced") {
      setForm((prev) => applyBasicAssumptions(prev));
    }

    setWizardMode(nextMode);
    trackEvent("wizard_mode_switched", {
      fromMode: previousMode,
      toMode: nextMode,
      stepId: step,
    });

    if (nextMode === "basic") {
      trackEvent("wizard_basic_started", {
        entry: "switch",
        stepId: step,
      });
    }

    if (result && lastCalculatedWizardMode && nextMode !== lastCalculatedWizardMode) {
      setResult(null);
      setLastCalculatedWizardMode(null);
      setLastCalculatedPayloadSignature(null);
      setProfileSaveLabel("");
      setSaveFeedback(null);
      setLastSavedProfileId(null);
      setDetailedAnalysisError("");
      setIsProvincialSignalsOpen(false);
      setExpandedProvinceCode(null);
      hasTrackedProvincialSignalsViewRef.current = null;
      setStep(1);
    }
  }

  function showAutoUpdateConfirmationToast() {
    toast.success(AUTO_UPDATE_TOAST_MESSAGE, {
      duration: 2600,
    });
  }

  function getStepFieldsForValidation(targetStep: number): string[] {
    if (!isBasicWizardMode) {
      return STEP_FIELDS[targetStep] ?? [];
    }

    if (targetStep === 1) {
      return [...STEP_FIELDS[1], ...STEP_FIELDS[2]];
    }

    if (targetStep === 2) {
      return STEP_FIELDS[3] ?? [];
    }

    if (targetStep === 3) {
      return STEP_FIELDS[4] ?? [];
    }

    if (targetStep === 4) {
      return STEP_FIELDS[5] ?? [];
    }

    if (targetStep === ADVANCED_TOTAL_STEPS) {
      return [
        ...(STEP_FIELDS[1] ?? []),
        ...(STEP_FIELDS[2] ?? []),
        ...(STEP_FIELDS[3] ?? []),
        ...(STEP_FIELDS[4] ?? []),
        ...(STEP_FIELDS[5] ?? []),
      ];
    }

    return STEP_FIELDS[targetStep] ?? [];
  }

  function applyStepValidation(targetStep: number): boolean {
    const stepFields = getStepFieldsForValidation(targetStep);
    const nextErrors: Record<string, string> = {};

    const validation = validateCrsInput(
      toPayload(effectiveForm, includeSpouseLanguageForPayload),
    );
    if (!validation.ok) {
      for (const issue of validation.errors) {
        if (isErrorInStep(issue.field, stepFields)) {
          nextErrors[issue.field] = issue.message;
        }
      }
    }

    const clientOnlyErrors = getClientOnlyErrors(effectiveForm);
    for (const [field, message] of Object.entries(clientOnlyErrors)) {
      if (isErrorInStep(field, stepFields)) {
        nextErrors[field] = message;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrorByField(nextErrors);
      focusFirstError(nextErrors, stepFields);
      return false;
    }

    setErrorByField({});
    return true;
  }

  function onNext() {
    setServerError("");
    if (!applyStepValidation(step)) {
      return;
    }

    const nextStep = Math.min(currentTotalSteps, step + 1);
    if (nextStep !== step) {
      trackEvent("simulation_step_advanced", { from: step, to: nextStep });
      setStep(nextStep);
    }
  }

  function onBack() {
    setServerError("");
    setStep((prev) => Math.max(1, prev - 1));
  }

  function onEditReviewStep(targetStep: number) {
    setServerError("");
    setStep(targetStep);
    trackEvent("simulation_review_section_edit_clicked", {
      from: ADVANCED_TOTAL_STEPS,
      to: targetStep,
    });
  }

  function onReset() {
    setForm(INITIAL_FORM);
    setResult(null);
    setLastCalculatedWizardMode(null);
    setLastCalculatedPayloadSignature(null);
    setProfileSaveLabel("");
    setErrorByField({});
    setServerError("");
    setSaveFeedback(null);
    setLastSavedProfileId(null);
    setDetailedAnalysisError("");
    setIsRequestingDetailedAnalysis(false);
    setPendingManualResultScroll(false);
    pendingSaveIdempotencyKeyRef.current = null;
    if (autoRefreshTimeoutRef.current) {
      clearTimeout(autoRefreshTimeoutRef.current);
      autoRefreshTimeoutRef.current = null;
    }
    setStep(1);
    setShowSpouseEducationDetails(false);
    setShowSpouseLanguageDetails(false);
    setShowSpouseExperienceDetails(false);
    setIsProvincialSignalsOpen(false);
    setExpandedProvinceCode(null);
    hasTrackedProvincialSignalsViewRef.current = null;
    trackEvent("simulation_reset");
  }

  function resetSpouseEducationToDefault() {
    setForm((prev) => ({
      ...prev,
      spouseEducationLevel: "less_than_secondary",
    }));
  }

  function resetSpouseLanguageToDefault() {
    setForm((prev) => ({
      ...prev,
      spouseLanguageScores: { ...DEFAULT_ABILITY_STRINGS },
      spouseLanguageOverallClb: "0",
      spouseLanguageSelfAssessment: "not_provided",
      spouseLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
    }));
  }

  function resetSpouseExperienceToDefault() {
    setForm((prev) => ({
      ...prev,
      spouseCanadianExperienceYears: "0",
    }));
  }

  function togglePreferredProvince(
    provinceCode: ProvinceCode,
    checked: boolean | "indeterminate",
  ) {
    const shouldSelect = checked === true;
    let selectedCount = form.preferredProvinces.length;
    let blockedByLimit = false;

    setForm((prev) => {
      const isSelected = prev.preferredProvinces.includes(provinceCode);
      if (isSelected === shouldSelect) {
        selectedCount = prev.preferredProvinces.length;
        return prev;
      }

      if (shouldSelect && prev.preferredProvinces.length >= 3) {
        blockedByLimit = true;
        selectedCount = prev.preferredProvinces.length;
        return prev;
      }

      const nextPreferredProvinces = shouldSelect
        ? [...prev.preferredProvinces, provinceCode]
        : prev.preferredProvinces.filter((code) => code !== provinceCode);

      selectedCount = nextPreferredProvinces.length;
      return {
        ...prev,
        preferredProvinces: nextPreferredProvinces,
      };
    });

    if (blockedByLimit) {
      setErrorByField((prev) => ({
        ...prev,
        preferredProvinces: "Select up to 3 preferred provinces or territories.",
      }));
    } else {
      setErrorByField((prev) =>
        Object.fromEntries(
          Object.entries(prev).filter(([key]) => !key.startsWith("preferredProvinces")),
        ),
      );
    }

    trackEvent("province_preference_selected", {
      provinceCode,
      selected: shouldSelect && !blockedByLimit,
      blockedByLimit,
      selectedCount,
    });
  }

  async function onCalculate(trigger: "manual" | "auto" = "manual") {
    const payload = toPayload(effectiveForm, includeSpouseLanguageForPayload);

    setServerError("");
    setSaveFeedback(null);
    setLastSavedProfileId(null);
    pendingSaveIdempotencyKeyRef.current = null;

    if (trigger === "manual") {
      setDetailedAnalysisError("");
      setIsRequestingDetailedAnalysis(false);
      if (!applyStepValidation(ADVANCED_TOTAL_STEPS)) {
        return;
      }
    } else {
      const payloadValidation = validateCrsInput(payload);
      if (!payloadValidation.ok) {
        return;
      }
      if (Object.keys(getClientOnlyErrors(effectiveForm)).length > 0) {
        return;
      }
    }

    setIsLoading(true);
    trackEvent("simulation_calculation_started", { trigger });

    try {
      const response = await fetch("/api/simulation/crs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as
        | { ok: true; result: CrsResult }
        | {
            ok: false;
            error: string;
            details?: Array<{ field: string; message: string }>;
          };

      if (!response.ok || !data.ok) {
        if (trigger === "manual" && "details" in data && Array.isArray(data.details)) {
          const nextErrors: Record<string, string> = {};
          for (const issue of data.details) {
            nextErrors[issue.field] = issue.message;
          }
          setErrorByField(nextErrors);
          focusFirstError(nextErrors, STEP_FIELDS[ADVANCED_TOTAL_STEPS]);
        }
        if (trigger === "manual") {
          setServerError(
            "error" in data ? data.error : "Unable to calculate your score.",
          );
        }
        trackEvent("simulation_calculation_failed", { trigger });
        return;
      }

      setErrorByField({});
      setResult(normalizeCrsResult(data.result));
      if (trigger === "manual") {
        setPendingManualResultScroll(true);
      }
      setLastCalculatedWizardMode(wizardMode);
      setLastCalculatedPayloadSignature(JSON.stringify(payload));
      trackEvent("simulation_calculation_completed", {
        trigger,
        total: data.result.total,
        tier: data.result.competitivenessTier,
        rulesetVersion: data.result.rulesetVersion,
      });

      if (trigger === "auto") {
        showAutoUpdateConfirmationToast();
      }

      if (trigger === "manual" && wizardMode === "basic") {
        trackEvent("wizard_basic_completed", {
          stepId: step,
          total: data.result.total,
          tier: data.result.competitivenessTier,
        });
        trackEvent("estimate_generated_after_basic", {
          total: data.result.total,
          tier: data.result.competitivenessTier,
        });
      }
    } catch {
      if (trigger === "manual") {
        setServerError("Network error. Please try again.");
      }
      trackEvent("simulation_calculation_failed", {
        trigger,
        reason: "network_error",
      });
    } finally {
      setIsLoading(false);
    }
  }

  calculateRef.current = onCalculate;

  useEffect(() => {
    if (!pendingManualResultScroll || !result) {
      return;
    }

    if (resultSectionRef.current) {
      resultSectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }

    setPendingManualResultScroll(false);
  }, [pendingManualResultScroll, result]);

  useEffect(() => {
    if (!result || !isResultStale || isLoading || isSavingProfile || isRequestingDetailedAnalysis) {
      return;
    }

    if (autoRefreshTimeoutRef.current) {
      clearTimeout(autoRefreshTimeoutRef.current);
      autoRefreshTimeoutRef.current = null;
    }

    autoRefreshTimeoutRef.current = setTimeout(() => {
      void calculateRef.current("auto");
      autoRefreshTimeoutRef.current = null;
    }, 700);

    return () => {
      if (autoRefreshTimeoutRef.current) {
        clearTimeout(autoRefreshTimeoutRef.current);
        autoRefreshTimeoutRef.current = null;
      }
    };
  }, [
    result,
    isResultStale,
    isLoading,
    isSavingProfile,
    isRequestingDetailedAnalysis,
  ]);

  useEffect(() => {
    return () => {
      if (autoRefreshTimeoutRef.current) {
        clearTimeout(autoRefreshTimeoutRef.current);
      }
    };
  }, []);

  async function saveCurrentProfile(options?: {
    showSuccessFeedback?: boolean;
    labelOverride?: string;
  }): Promise<string | null> {
    if (!result || !sessionUser) {
      return null;
    }

    if (isResultStale || !lastCalculatedPayloadSignature) {
      setSaveFeedback({
        tone: "error",
        message: "Please wait for the latest automatic update before saving this profile.",
      });
      trackEvent("profile_save_failed", { reason: "result_stale" });
      return null;
    }

    const existingKey = pendingSaveIdempotencyKeyRef.current;
    const idempotencyKey =
      existingKey ||
      (typeof window !== "undefined" && window.crypto?.randomUUID
        ? window.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

    pendingSaveIdempotencyKeyRef.current = idempotencyKey;
    setIsSavingProfile(true);
    setSaveFeedback(null);

    try {
      const payload = toPayload(effectiveForm, includeSpouseLanguageForPayload);
      const response = await fetch("/api/profiles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          payload,
          label:
            (typeof options?.labelOverride === "string"
              ? options.labelOverride.trim().replace(/\s+/g, " ")
              : normalizedProfileSaveLabel) || suggestedProfileLabel,
          idempotencyKey,
        }),
      });

      const data = (await response.json()) as
        | {
            ok: true;
            created: boolean;
            profile: { id: string; label: string };
          }
        | { ok: false; error?: string };

      if (!response.ok || !data.ok) {
        const message =
          "error" in data && data.error
            ? data.error
            : "Unable to save your profile right now. Please try again.";
        setSaveFeedback({
          tone: "error",
          message,
        });
        trackEvent("profile_save_failed", { reason: "api_error" });
        return null;
      }

      setLastSavedProfileId(data.profile.id);
      if (options?.showSuccessFeedback !== false) {
        setSaveFeedback({
          tone: "success",
          message: data.created
            ? "Profile saved to your account."
            : "This profile save was already completed.",
        });
      }
      clearSaveIntentFromUrl();
      pendingSaveIdempotencyKeyRef.current = null;
      trackEvent("profile_save_succeeded", {
        profileId: data.profile.id,
        created: data.created,
        hasCustomLabel: hasCustomProfileSaveLabel,
      });
      if (lastCalculatedWizardMode === "basic" && !isResultStale) {
        trackEvent("profile_saved_after_basic_result", {
          profileId: data.profile.id,
          created: data.created,
        });
      }
      return data.profile.id;
    } catch {
      setSaveFeedback({
        tone: "error",
        message: "Network error while saving profile. Please try again.",
      });
      trackEvent("profile_save_failed", { reason: "network_error" });
      return null;
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function onSaveProfile() {
    if (!result) {
      return;
    }

    if (isResultStale || !lastCalculatedPayloadSignature) {
      setSaveFeedback({
        tone: "error",
        message: "Please wait for the latest automatic update before saving this profile.",
      });
      trackEvent("profile_save_clicked", {
        isAuthenticated: Boolean(sessionUser),
        resultStale: true,
        hasCustomLabel: hasCustomProfileSaveLabel,
      });
      trackEvent("profile_save_failed", { reason: "result_stale" });
      return;
    }

    if (!sessionUser) {
      trackEvent("profile_save_clicked", {
        isAuthenticated: false,
        resultStale: false,
        hasCustomLabel: hasCustomProfileSaveLabel,
      });
      const redirectTo = buildSaveIntentRedirectPath();
      window.location.href = `/login?redirectTo=${encodeURIComponent(redirectTo)}`;
      return;
    }

    openProfileTitleModal();
  }

  async function confirmSaveProfile() {
    trackEvent("profile_save_clicked", {
      isAuthenticated: true,
      resultStale: false,
      hasCustomLabel: hasCustomProfileSaveLabelDraft,
    });

    setProfileSaveLabel(normalizedProfileSaveLabelDraft);
    setIsProfileTitleModalOpen(false);
    await saveCurrentProfile({
      showSuccessFeedback: true,
      labelOverride: normalizedProfileSaveLabelDraft,
    });
  }

  function openProfileTitleModal() {
    setProfileSaveLabelDraft(profileSaveLabel);
    setIsProfileTitleModalOpen(true);
  }

  function closeProfileTitleModal() {
    setIsProfileTitleModalOpen(false);
  }

  async function onRequestDetailedAnalysis() {
    if (!result || isRequestingDetailedAnalysis) {
      return;
    }

    setDetailedAnalysisError("");
    trackEvent("detailed_analysis_cta_clicked", {
      location: "crs_result",
      isAuthenticated: Boolean(sessionUser),
      hasSavedProfile: Boolean(lastSavedProfileId),
    });
    if (lastCalculatedWizardMode === "basic") {
      trackEvent("detailed_analysis_cta_clicked_post_basic_result", {
        location: "crs_result",
        isAuthenticated: Boolean(sessionUser),
        hasSavedProfile: Boolean(lastSavedProfileId),
        resultStale: isResultStale,
      });
    }

    if (isResultStale || !lastCalculatedPayloadSignature) {
      setDetailedAnalysisError(
        "Please wait for the latest automatic update before requesting detailed analysis.",
      );
      trackEvent("detailed_analysis_checkout_session_failed", {
        reason: "result_stale",
      });
      return;
    }

    if (!sessionUser) {
      trackEvent("detailed_analysis_checkout_session_failed", {
        reason: "not_authenticated",
      });
      const redirectTo = buildSaveIntentRedirectPath();
      window.location.href = `/login?redirectTo=${encodeURIComponent(redirectTo)}`;
      return;
    }

    setIsRequestingDetailedAnalysis(true);

    try {
      let profileId = lastSavedProfileId;
      if (!profileId) {
        profileId = await saveCurrentProfile({ showSuccessFeedback: false });
      }

      if (!profileId) {
        setDetailedAnalysisError("Unable to save profile for checkout. Please try again.");
        trackEvent("detailed_analysis_checkout_session_failed", {
          reason: "save_failed",
        });
        return;
      }

      trackEvent("detailed_analysis_checkout_clicked", { profileId });
      const response = await fetch("/api/payments/checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          profileId,
          idempotencyKey: buildIdempotencyKey(),
        }),
      });

      const data = (await response.json()) as CheckoutApiResponse;
      if (!response.ok || !data.ok) {
        const error =
          "error" in data && typeof data.error === "string"
            ? data.error
            : "Unable to start checkout right now.";
        setDetailedAnalysisError(error);
        trackEvent("detailed_analysis_checkout_session_failed", {
          profileId,
          reason: "api_error",
          statusCode: response.status,
        });
        return;
      }

      trackEvent("detailed_analysis_checkout_session_created", {
        profileId,
        checkoutSessionId: data.checkoutSessionId,
      });
      window.location.assign(data.checkoutUrl);
    } catch {
      setDetailedAnalysisError("Network error. Please try again.");
      trackEvent("detailed_analysis_checkout_session_failed", {
        reason: "network_error",
      });
    } finally {
      setIsRequestingDetailedAnalysis(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-10 sm:px-6">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed">
        <section
          className={`rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm ${
            result ? "order-3" : "order-2"
          }`}
        >
          <div className="mb-4">
            <h1 className="text-xl font-semibold text-zinc-900">
              {isBasicWizardMode ? "Immigration Assessment Wizard" : "CRS Estimate Wizard"}
            </h1>
            <p className="mt-1 text-xs text-zinc-600">
              Educational estimate only. Not legal advice.
            </p>
          </div>
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-zinc-700">
                Step {step} of {currentTotalSteps}
              </p>
              <p className="text-xs text-zinc-600">{currentStepTitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-2 py-1">
                <span
                  className={`text-[11px] font-medium ${
                    isBasicWizardMode ? "text-red-700" : "text-zinc-500"
                  }`}
                >
                  Basic
                </span>
                <Switch
                  id="wizard-mode-switch"
                  checked={!isBasicWizardMode}
                  onCheckedChange={(checked) =>
                    switchWizardMode(checked ? "advanced" : "basic")
                  }
                  aria-label="Toggle wizard mode"
                />
                <span
                  className={`text-[11px] font-medium ${
                    !isBasicWizardMode ? "text-red-700" : "text-zinc-500"
                  }`}
                >
                  Advanced
                </span>
              </div>
              <Button
                type="button"
                onClick={() => setShowGuidance((prev) => !prev)}
                variant="outline"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  showGuidance
                    ? "border-red-300 bg-red-50 text-red-700 hover:bg-red-100"
                    : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" />
                {showGuidance ? "Hide guidance" : "Show guidance"}
              </Button>
            </div>
          </div>

          <Collapsible
            open={isTermsOpen}
            onOpenChange={setIsTermsOpen}
            className="mb-4 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600"
          >
            <CollapsibleTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                className="h-auto w-full justify-start gap-1.5 px-0 py-0 text-xs font-medium text-zinc-700 hover:bg-transparent"
              >
                <Info className="h-3.5 w-3.5 text-zinc-500" />
                Need help with terms?
                <ChevronDown
                  className={cn("ml-auto h-3.5 w-3.5 transition-transform", isTermsOpen && "rotate-180")}
                />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2 space-y-1 leading-5">
              <p>
                <span className="font-medium">CRS:</span> Comprehensive Ranking System score used
                in Express Entry.
              </p>
              {!isBasicWizardMode && (
                <p>
                  <span className="font-medium">ECA:</span> Educational Credential Assessment for
                  foreign education.
                </p>
              )}
              <p>
                <span className="font-medium">CLB/NCLC:</span> Canadian language benchmark levels
                (0-10), often converted from IELTS/CELPIP/PTE/TEF/TCF.
              </p>
              <p>
                <span className="font-medium">PR:</span> Permanent Resident.
              </p>
            </CollapsibleContent>
          </Collapsible>

          <Progress value={progressPercent} className="mb-6" />

          {showGuidance && <StepGuidancePanel step={step} wizardMode={wizardMode} />}

          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                {isBasicWizardMode ? "How old are you? (17+)" : "Age (17+)"}
                <Input
                  type="number"
                  min={17}
                  data-field="age"
                  value={form.age}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, age: event.target.value }))
                  }
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                />
                {errorByField.age && (
                  <span className="text-xs text-red-700">{errorByField.age}</span>
                )}
              </Label>

              <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                {isBasicWizardMode
                  ? "What best matches your profession area?"
                  : "Profession area (IRCC market category)"}
                <Select
                  data-field="professionMarketCategory"
                  value={form.professionMarketCategory}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      professionMarketCategory:
                        event.target.value as FormState["professionMarketCategory"],
                    }))
                  }
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                >
                  <SelectItem value={EMPTY_SELECT_VALUE}>Select</SelectItem>
                  {PROFESSION_MARKET_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </Select>
                {errorByField.professionMarketCategory && (
                  <span className="text-xs text-red-700">
                    {errorByField.professionMarketCategory}
                  </span>
                )}
              </Label>

              {isBasicWizardMode && (
                <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  What is your highest completed education?
                  <Select
                    data-field="educationLevel"
                    value={form.educationLevel}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        educationLevel: event.target.value as FormState["educationLevel"],
                      }))
                    }
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                  >
                    <SelectItem value={EMPTY_SELECT_VALUE}>Select</SelectItem>
                    {EDUCATION_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </Select>
                  {errorByField.educationLevel && (
                    <span className="text-xs text-red-700">
                      {errorByField.educationLevel}
                    </span>
                  )}
                </Label>
              )}

              {isBasicWizardMode ? null : (
                <>
              <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                Marital/common-law status
                <Select
                  data-field="maritalStatus"
                  value={form.maritalStatus}
                  onChange={(event) =>
                    setForm((prev) => {
                      const maritalStatus =
                        event.target.value as FormState["maritalStatus"];

                      if (maritalStatus === "single") {
                        return {
                          ...prev,
                          maritalStatus,
                          spouseSituation: "none",
                          spouseNonAccompanyingReason: "",
                          spouseEducationLevel: "less_than_secondary",
                          spouseCanadianExperienceYears: "0",
                          spouseLanguageScores: { ...DEFAULT_ABILITY_STRINGS },
                          spouseLanguageOverallClb: "0",
                          spouseLanguageSelfAssessment: "not_provided",
                          spouseLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
                        };
                      }

                      if (maritalStatus === "married") {
                        return {
                          ...prev,
                          maritalStatus,
                          spouseSituation:
                            prev.spouseSituation === "" || prev.spouseSituation === "none"
                              ? "non_accompanying_or_citizen_or_pr"
                              : prev.spouseSituation,
                          spouseNonAccompanyingReason:
                            prev.spouseSituation === "accompanying"
                              ? ""
                              : prev.spouseNonAccompanyingReason || "not_accompanying",
                        };
                      }

                      return {
                        ...prev,
                        maritalStatus,
                      };
                    })
                  }
                  className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                >
                  <SelectItem value={EMPTY_SELECT_VALUE}>Select</SelectItem>
                  <SelectItem value="single">Single</SelectItem>
                  <SelectItem value="married">Married / common-law</SelectItem>
                </Select>
                {errorByField.maritalStatus && (
                  <span className="text-xs text-red-700">
                    {errorByField.maritalStatus}
                  </span>
                )}
              </Label>

              {form.maritalStatus === "married" && (
                <div className="sm:col-span-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <p className="text-sm font-medium text-zinc-800">
                    Spouse/common-law section
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {isBasicWizardMode
                      ? "Choose the spouse pathway that best matches your current plan."
                      : "Select the spouse pathway. Detailed spouse factors are optional and can be entered later only if spouse is accompanying."}
                  </p>
                  <RadioGroup
                    data-field="spouseSituation"
                    value={
                      form.spouseSituation === "accompanying"
                        ? "accompanying"
                        : form.spouseNonAccompanyingReason === "spouse_citizen_or_pr"
                          ? "spouse_citizen_or_pr"
                          : "not_accompanying"
                    }
                    onValueChange={(next) => {
                      setForm((prev) => {
                        if (next === "accompanying") {
                          return {
                            ...prev,
                            spouseSituation: "accompanying",
                            spouseNonAccompanyingReason: "",
                          };
                        }

                        if (next === "spouse_citizen_or_pr") {
                          return {
                            ...prev,
                            spouseSituation: "non_accompanying_or_citizen_or_pr",
                            spouseNonAccompanyingReason: "spouse_citizen_or_pr",
                          };
                        }

                        return {
                          ...prev,
                          spouseSituation: "non_accompanying_or_citizen_or_pr",
                          spouseNonAccompanyingReason: "not_accompanying",
                        };
                      });
                    }}
                    className="mt-3 space-y-3"
                  >
                    <Label
                      htmlFor="spouse-path-accompanying"
                      className="flex cursor-pointer items-start gap-3 text-sm text-zinc-700"
                    >
                      <RadioGroupItem id="spouse-path-accompanying" value="accompanying" className="mt-0.5" />
                      <span>Spouse/common-law partner is accompanying</span>
                    </Label>
                    <Label
                      htmlFor="spouse-path-not-accompanying"
                      className="flex cursor-pointer items-start gap-3 text-sm text-zinc-700"
                    >
                      <RadioGroupItem id="spouse-path-not-accompanying" value="not_accompanying" className="mt-0.5" />
                      <span>Spouse/common-law partner is not accompanying</span>
                    </Label>
                    <Label
                      htmlFor="spouse-path-citizen-pr"
                      className="flex cursor-pointer items-start gap-3 text-sm text-zinc-700"
                    >
                      <RadioGroupItem id="spouse-path-citizen-pr" value="spouse_citizen_or_pr" className="mt-0.5" />
                      <span>
                        Spouse/common-law partner is already a Canadian citizen or permanent resident
                      </span>
                    </Label>
                  </RadioGroup>
                  {(errorByField.spouseSituation ||
                    errorByField.spouseNonAccompanyingReason) && (
                    <span className="mt-3 block text-xs text-red-700">
                      {errorByField.spouseSituation || errorByField.spouseNonAccompanyingReason}
                    </span>
                  )}
                </div>
              )}
                </>
              )}
            </div>
          )}

          {!isBasicWizardMode && step === 2 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  Highest education
                  <Select
                    data-field="educationLevel"
                    value={form.educationLevel}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        educationLevel: event.target.value as FormState["educationLevel"],
                      }))
                    }
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                  >
                    <SelectItem value={EMPTY_SELECT_VALUE}>Select</SelectItem>
                    {EDUCATION_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </Select>
                  {errorByField.educationLevel && (
                    <span className="text-xs text-red-700">
                      {errorByField.educationLevel}
                    </span>
                  )}
                </Label>

                {isBasicWizardMode ? null : (
                  <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    Foreign-education assessment status (ECA)
                    <Select
                      data-field="educationCredentialAssessmentStatus"
                      value={form.educationCredentialAssessmentStatus}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          educationCredentialAssessmentStatus:
                            event.target.value as FormState["educationCredentialAssessmentStatus"],
                        }))
                      }
                      className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                    >
                      <SelectItem value={EMPTY_SELECT_VALUE}>Select</SelectItem>
                      <SelectItem value="not_required">
                        Not required (highest credential completed in Canada)
                      </SelectItem>
                      <SelectItem value="has_valid_eca">
                        Yes, I have a valid assessment report (ECA)
                      </SelectItem>
                      <SelectItem value="no_valid_eca_or_pending">
                        No valid assessment report yet / in progress (ECA)
                      </SelectItem>
                    </Select>
                    {showGuidance && (
                      <span className="text-xs text-zinc-500">
                        We use this to interpret education points with the right context.
                      </span>
                    )}
                    {errorByField.educationCredentialAssessmentStatus && (
                      <span className="text-xs text-red-700">
                        {errorByField.educationCredentialAssessmentStatus}
                      </span>
                    )}
                  </Label>
                )}
              </div>

              {showGuidance && !isBasicWizardMode && (
                <Collapsible
                  open={isEcaMeaningOpen}
                  onOpenChange={setIsEcaMeaningOpen}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 p-4"
                >
                  <CollapsibleTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-auto w-full justify-start px-0 py-0 text-sm font-medium text-zinc-800 hover:bg-transparent"
                    >
                      What this assessment means
                      <ChevronDown
                        className={cn(
                          "ml-auto h-4 w-4 transition-transform",
                          isEcaMeaningOpen && "rotate-180",
                        )}
                      />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-2 text-xs leading-5 text-zinc-600">
                    ECA means Educational Credential Assessment. It is a report used to compare a
                    foreign education credential with Canadian standards. If you are unsure,
                    choose the conservative option and update later.
                  </CollapsibleContent>
                </Collapsible>
              )}

              {spouseIsAccompanying && (
                isBasicWizardMode ? (
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                    <p className="text-sm font-semibold text-zinc-800">
                      Spouse education (optional)
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                      Basic mode skips spouse education by default for faster completion.
                    </p>
                    <Button
                      type="button"
                      onClick={() => switchWizardMode("advanced")}
                      variant="outline"
                      size="sm"
                      className="mt-3 rounded-lg"
                    >
                      Switch to advanced to add spouse education
                    </Button>
                  </div>
                ) : (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <p className="text-sm font-semibold text-zinc-800">
                    Spouse education (optional but relevant)
                  </p>
                  <p className="mt-1 text-xs text-zinc-600">
                    Express Entry can be submitted without spouse details. If provided,
                    spouse factors may improve the CRS estimate.
                  </p>
                  {!showSpouseEducationDetails ? (
                    <div className="mt-3 space-y-3">
                      <Button
                        type="button"
                        onClick={() => setShowSpouseEducationDetails(true)}
                        variant="outline"
                        size="sm"
                        className="rounded-lg"
                      >
                        Add spouse education
                      </Button>
                      <p className="rounded-lg border border-zinc-200 bg-white p-3 text-xs text-zinc-600">
                        Spouse education is currently using default value (less than
                        secondary).
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          onClick={() => {
                            resetSpouseEducationToDefault();
                            setShowSpouseEducationDetails(false);
                          }}
                          variant="outline"
                          size="sm"
                          className="rounded-lg"
                        >
                          Skip spouse education
                        </Button>
                      </div>
                    <Label className="mt-4 flex flex-col gap-2 text-sm font-medium text-zinc-700">
                      Spouse education
                      <Select
                        data-field="spouseEducationLevel"
                        value={form.spouseEducationLevel}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            spouseEducationLevel:
                              event.target.value as FormState["spouseEducationLevel"],
                          }))
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                      >
                        {EDUCATION_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </Select>
                      {errorByField.spouseEducationLevel && (
                        <span className="text-xs text-red-700">
                          {errorByField.spouseEducationLevel}
                        </span>
                      )}
                    </Label>
                    </>
                  )}
                </div>
                )
              )}
            </div>
          )}

          {((isBasicWizardMode && step === 2) || (!isBasicWizardMode && step === 3)) && (
            isBasicWizardMode ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    Primary official language
                    <Select
                      data-field="firstLanguageType"
                      value={form.firstLanguageType}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          firstLanguageType:
                            event.target.value as FormState["firstLanguageType"],
                        }))
                      }
                      className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                    >
                      <SelectItem value="english">English</SelectItem>
                      <SelectItem value="french">French</SelectItem>
                    </Select>
                    {errorByField.firstLanguageType && (
                      <span className="text-xs text-red-700">
                        {errorByField.firstLanguageType}
                      </span>
                    )}
                  </Label>

                  <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    Second official language
                    <Select
                      data-field="secondLanguageType"
                      value={form.secondLanguageType}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          secondLanguageType:
                            event.target.value as FormState["secondLanguageType"],
                        }))
                      }
                      className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                    >
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem
                        value="english"
                        disabled={form.firstLanguageType === "english"}
                      >
                        English
                      </SelectItem>
                      <SelectItem
                        value="french"
                        disabled={form.firstLanguageType === "french"}
                      >
                        French
                      </SelectItem>
                    </Select>
                    {errorByField.secondLanguageType && (
                      <span className="text-xs text-red-700">
                        {errorByField.secondLanguageType}
                      </span>
                    )}
                  </Label>
                </div>

                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    How would you rate your {form.firstLanguageType === "french" ? "French" : "English"} today?
                    <Select
                      value={form.firstLanguageSelfAssessment}
                      onChange={(event) =>
                        setForm((prev) => {
                          const level = event.target.value as LanguageSelfAssessmentLevel;
                          const clb = String(clbFromSelfAssessment(level));
                          return {
                            ...prev,
                            languageInputMode: "self_assessment",
                            firstLanguageSelfAssessment: level,
                            firstLanguageOverallClb: clb,
                            firstLanguageScores: toUniformAbilityStrings(clb),
                          };
                        })
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                    >
                      {LANGUAGE_SELF_ASSESSMENT_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </Select>
                  </Label>
                </div>

                {form.secondLanguageType !== "none" && (
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                    <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                      How would you rate your second language?
                      <Select
                        value={form.secondLanguageSelfAssessment}
                        onChange={(event) =>
                          setForm((prev) => {
                            const level = event.target.value as LanguageSelfAssessmentLevel;
                            const clb = String(clbFromSelfAssessment(level));
                            return {
                              ...prev,
                              languageInputMode: "self_assessment",
                              secondLanguageSelfAssessment: level,
                              secondLanguageOverallClb: clb,
                              secondLanguageScores: toUniformAbilityStrings(clb),
                            };
                          })
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                      >
                        {LANGUAGE_SELF_ASSESSMENT_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </Select>
                    </Label>
                  </div>
                )}

                {spouseIsAccompanying && (
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                    <p className="text-sm font-semibold text-zinc-800">Spouse language (optional)</p>
                    <p className="mt-1 text-xs text-zinc-600">
                      Basic mode keeps spouse language as not provided by default.
                    </p>
                    <Button
                      type="button"
                      onClick={() => switchWizardMode("advanced")}
                      variant="outline"
                      size="sm"
                      className="mt-3 rounded-lg"
                    >
                      Switch to advanced to enter spouse language
                    </Button>
                  </div>
                )}
              </div>
            ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  First official language
                  <Select
                    data-field="firstLanguageType"
                    value={form.firstLanguageType}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        firstLanguageType:
                          event.target.value as FormState["firstLanguageType"],
                      }))
                    }
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                  >
                    <SelectItem value="english">English</SelectItem>
                    <SelectItem value="french">French</SelectItem>
                  </Select>
                  {errorByField.firstLanguageType && (
                    <span className="text-xs text-red-700">
                      {errorByField.firstLanguageType}
                    </span>
                  )}
                </Label>

                <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  Second official language
                  <Select
                    data-field="secondLanguageType"
                    value={form.secondLanguageType}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        secondLanguageType:
                          event.target.value as FormState["secondLanguageType"],
                      }))
                    }
                    className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                  >
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem
                      value="english"
                      disabled={form.firstLanguageType === "english"}
                    >
                      English
                    </SelectItem>
                    <SelectItem
                      value="french"
                      disabled={form.firstLanguageType === "french"}
                    >
                      French
                    </SelectItem>
                  </Select>
                  {errorByField.secondLanguageType && (
                    <span className="text-xs text-red-700">
                      {errorByField.secondLanguageType}
                    </span>
                  )}
                </Label>
              </div>

              <p className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>
                  Canada has two official languages: English and French. Using one or both can
                  increase your CRS score.
                </span>
              </p>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                  Language score input format
                  <Select
                    value={form.languageInputMode}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        languageInputMode: event.target.value as LanguageInputMode,
                      }))
                    }
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                  >
                    <SelectItem value="self_assessment">
                      Self-assessment
                    </SelectItem>
                    <SelectItem value="benchmark">Single CLB/NCLC level</SelectItem>
                    <SelectItem value="exam">Official exam scores (auto-convert)</SelectItem>
                  </Select>
                </Label>
                <p className="mt-3 flex items-start gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                  <span>
                    {isSelfAssessmentMode
                      ? "Quick estimate mode: choose your level and we map it to CLB/NCLC."
                      : isExamInputMode
                      ? "Official exam mode: enter your real test scores."
                      : "Single CLB mode: choose one CLB/NCLC level for each selected language."}
                  </span>
                </p>
              </div>

              {isSelfAssessmentMode && (
                <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    First language self-assessment
                    <Select
                      value={form.firstLanguageSelfAssessment}
                      onChange={(event) =>
                        setForm((prev) => {
                          const level = event.target.value as LanguageSelfAssessmentLevel;
                          const clb = String(clbFromSelfAssessment(level));
                          return {
                            ...prev,
                            firstLanguageSelfAssessment: level,
                            firstLanguageOverallClb: clb,
                            firstLanguageScores: toUniformAbilityStrings(clb),
                          };
                        })
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                    >
                      {LANGUAGE_SELF_ASSESSMENT_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </Select>
                  </Label>

                  {form.secondLanguageType !== "none" ? (
                    <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                      Second language self-assessment
                      <Select
                        value={form.secondLanguageSelfAssessment}
                        onChange={(event) =>
                          setForm((prev) => {
                            const level = event.target.value as LanguageSelfAssessmentLevel;
                            const clb = String(clbFromSelfAssessment(level));
                            return {
                              ...prev,
                              secondLanguageSelfAssessment: level,
                              secondLanguageOverallClb: clb,
                              secondLanguageScores: toUniformAbilityStrings(clb),
                            };
                          })
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                      >
                        {LANGUAGE_SELF_ASSESSMENT_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </Select>
                    </Label>
                  ) : (
                    <p className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-white p-3 text-xs text-zinc-600">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span>
                        No second official language selected. You can continue with first-language
                        points only.
                      </span>
                    </p>
                  )}
                </div>
              )}

              {isSingleClbMode && (
                <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    First language overall CLB/NCLC
                    <Select
                      data-field="firstLanguageScores.speaking"
                      value={form.firstLanguageOverallClb}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          firstLanguageOverallClb: event.target.value,
                          firstLanguageScores: toUniformAbilityStrings(event.target.value),
                        }))
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                    >
                      {WHOLE_CLB_OPTIONS.map((value) => (
                        <SelectItem key={`first-clb-${value}`} value={value}>
                          CLB/NCLC {value}
                        </SelectItem>
                      ))}
                    </Select>
                  </Label>

                  {form.secondLanguageType !== "none" ? (
                    <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                      Second language overall CLB/NCLC
                      <Select
                        data-field="secondLanguageScores.speaking"
                        value={form.secondLanguageOverallClb}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            secondLanguageOverallClb: event.target.value,
                            secondLanguageScores: toUniformAbilityStrings(event.target.value),
                          }))
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                      >
                        {WHOLE_CLB_OPTIONS.map((value) => (
                          <SelectItem key={`second-clb-${value}`} value={value}>
                            CLB/NCLC {value}
                          </SelectItem>
                        ))}
                      </Select>
                    </Label>
                  ) : (
                    <p className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-white p-3 text-xs text-zinc-600">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span>
                        No second official language selected. You can continue with first-language
                        points only.
                      </span>
                    </p>
                  )}
                </div>
              )}

              {isExamInputMode && (
                <>
                  <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    First language exam
                    <Select
                      value={form.firstLanguageExamType}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          firstLanguageExamType: event.target.value as LanguageExamType,
                          firstLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
                          firstLanguageScores: { ...DEFAULT_ABILITY_STRINGS },
                        }))
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                    >
                      {firstLanguageExamOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </Select>
                  </Label>

                  <AbilityBlock
                    title="First language exam scores"
                    fieldPrefix="firstLanguageScores"
                    scores={form.firstLanguageExamScores}
                    errorByField={errorByField}
                    helperText={firstLanguageExamConfig.helperText}
                    inputSuffix={firstLanguageExamConfig.suffix}
                    min={firstLanguageExamConfig.min}
                    max={firstLanguageExamConfig.max}
                    step={firstLanguageExamConfig.step}
                    onChange={(ability, value) =>
                      setForm((prev) => ({
                        ...prev,
                        firstLanguageExamScores: {
                          ...prev.firstLanguageExamScores,
                          [ability]: value,
                        },
                        firstLanguageScores: {
                          ...prev.firstLanguageScores,
                          [ability]: String(
                            convertExamScoreToClb(prev.firstLanguageExamType, ability, value) ?? 0,
                          ),
                        },
                      }))
                    }
                  />

                  {form.secondLanguageType === "none" ? (
                    <p className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-600">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span>
                        No second official language selected, so second-language exam scores are
                        not required.
                      </span>
                    </p>
                  ) : (
                    <>
                      <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                        Second language exam
                        <Select
                          value={form.secondLanguageExamType}
                          onChange={(event) =>
                            setForm((prev) => ({
                              ...prev,
                              secondLanguageExamType: event.target.value as LanguageExamType,
                              secondLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
                              secondLanguageScores: { ...DEFAULT_ABILITY_STRINGS },
                            }))
                          }
                          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                        >
                          {secondLanguageExamOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </Select>
                      </Label>

                      <AbilityBlock
                        title="Second language exam scores"
                        fieldPrefix="secondLanguageScores"
                        scores={form.secondLanguageExamScores}
                        errorByField={errorByField}
                        helperText={secondLanguageExamConfig.helperText}
                        inputSuffix={secondLanguageExamConfig.suffix}
                        min={secondLanguageExamConfig.min}
                        max={secondLanguageExamConfig.max}
                        step={secondLanguageExamConfig.step}
                        onChange={(ability, value) =>
                          setForm((prev) => ({
                            ...prev,
                            secondLanguageExamScores: {
                              ...prev.secondLanguageExamScores,
                              [ability]: value,
                            },
                            secondLanguageScores: {
                              ...prev.secondLanguageScores,
                              [ability]: String(
                                convertExamScoreToClb(prev.secondLanguageExamType, ability, value) ??
                                  0,
                              ),
                            },
                          }))
                        }
                      />
                    </>
                  )}
                </>
              )}

              {spouseIsAccompanying && (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <p className="text-sm font-semibold text-zinc-800">
                    Spouse language (optional but relevant)
                  </p>
                  <p className="mt-1 flex items-start gap-2 text-xs text-zinc-600">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    <span>
                      Spouse language is optional. Add it if you want a more complete estimate and
                      possible spouse-factor points.
                    </span>
                  </p>
                  {!showSpouseLanguageDetails ? (
                    <div className="mt-3 space-y-3">
                      <Button
                        type="button"
                        onClick={() => setShowSpouseLanguageDetails(true)}
                        variant="outline"
                        size="sm"
                        className="rounded-lg"
                      >
                        Add spouse language
                      </Button>
                      <p className="flex items-start gap-2 rounded-lg border border-zinc-200 bg-white p-3 text-xs text-zinc-600">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                        <span>
                          Spouse language is currently skipped (defaults: all abilities are 0).
                        </span>
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3">
                      <div className="mb-3 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          onClick={() => {
                            resetSpouseLanguageToDefault();
                            setShowSpouseLanguageDetails(false);
                          }}
                          variant="outline"
                          size="sm"
                          className="rounded-lg"
                        >
                          Skip spouse language
                        </Button>
                      </div>
                      {isSelfAssessmentMode && (
                        <Label className="mb-3 flex flex-col gap-2 text-sm font-medium text-zinc-700">
                          Spouse language self-assessment
                          <Select
                            value={form.spouseLanguageSelfAssessment}
                            onChange={(event) =>
                              setForm((prev) => {
                                const level = event.target.value as LanguageSelfAssessmentLevel;
                                const clb = String(clbFromSelfAssessment(level));
                                return {
                                  ...prev,
                                  spouseLanguageSelfAssessment: level,
                                  spouseLanguageOverallClb: clb,
                                  spouseLanguageScores: toUniformAbilityStrings(clb),
                                };
                              })
                            }
                            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                          >
                            {LANGUAGE_SELF_ASSESSMENT_OPTIONS.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </Select>
                        </Label>
                      )}

                      {isSingleClbMode && (
                        <Label className="mb-3 flex flex-col gap-2 text-sm font-medium text-zinc-700">
                          Spouse language overall CLB/NCLC
                          <Select
                            data-field="spouseLanguageScores.speaking"
                            value={form.spouseLanguageOverallClb}
                            onChange={(event) =>
                              setForm((prev) => ({
                                ...prev,
                                spouseLanguageOverallClb: event.target.value,
                                spouseLanguageScores: toUniformAbilityStrings(event.target.value),
                              }))
                            }
                            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                          >
                            {WHOLE_CLB_OPTIONS.map((value) => (
                              <SelectItem key={`spouse-clb-${value}`} value={value}>
                                CLB/NCLC {value}
                              </SelectItem>
                            ))}
                          </Select>
                        </Label>
                      )}

                      {isExamInputMode && (
                        <>
                          <Label className="mb-3 flex flex-col gap-2 text-sm font-medium text-zinc-700">
                            Spouse language exam
                            <Select
                              value={form.spouseLanguageExamType}
                              onChange={(event) =>
                                setForm((prev) => ({
                                  ...prev,
                                  spouseLanguageExamType: event.target.value as LanguageExamType,
                                  spouseLanguageExamScores: { ...EMPTY_ABILITY_STRINGS },
                                  spouseLanguageScores: { ...DEFAULT_ABILITY_STRINGS },
                                }))
                              }
                              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                            >
                              {ALL_EXAM_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </Select>
                          </Label>
                          <AbilityBlock
                            title="Spouse language exam scores"
                            fieldPrefix="spouseLanguageScores"
                            scores={form.spouseLanguageExamScores}
                            errorByField={errorByField}
                            helperText={spouseLanguageExamConfig.helperText}
                            inputSuffix={spouseLanguageExamConfig.suffix}
                            min={spouseLanguageExamConfig.min}
                            max={spouseLanguageExamConfig.max}
                            step={spouseLanguageExamConfig.step}
                            onChange={(ability, value) =>
                              setForm((prev) => ({
                                ...prev,
                                spouseLanguageExamScores: {
                                  ...prev.spouseLanguageExamScores,
                                  [ability]: value,
                                },
                                spouseLanguageScores: {
                                  ...prev.spouseLanguageScores,
                                  [ability]: String(
                                    convertExamScoreToClb(
                                      prev.spouseLanguageExamType,
                                      ability,
                                      value,
                                    ) ?? 0,
                                  ),
                                },
                              }))
                            }
                          />
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
            )
          )}

          {((isBasicWizardMode && step === 3) || (!isBasicWizardMode && step === 4)) && (
            isBasicWizardMode ? (
              <div className="space-y-5">
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <p className="text-sm font-semibold text-zinc-800">Work experience</p>
                  <p className="mt-1 text-xs text-zinc-600">
                    Use your best estimate with whole-year values.
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                      Canadian work experience (years)
                      <Select
                        data-field="canadianExperienceYears"
                        value={form.canadianExperienceYears}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            canadianExperienceYears: event.target.value,
                          }))
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                      >
                        {CANADIAN_EXPERIENCE_OPTIONS.map((value) => (
                          <SelectItem key={`basic-canadian-exp-${value}`} value={value}>
                            {value}
                          </SelectItem>
                        ))}
                      </Select>
                    </Label>

                    <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                      Foreign work experience (years)
                      <Select
                        data-field="foreignExperienceYears"
                        value={form.foreignExperienceYears}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            foreignExperienceYears: event.target.value,
                          }))
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                      >
                        {FOREIGN_EXPERIENCE_OPTIONS.map((value) => (
                          <SelectItem key={`basic-foreign-exp-${value}`} value={value}>
                            {value}
                          </SelectItem>
                        ))}
                      </Select>
                    </Label>
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <p className="text-sm font-semibold text-zinc-800">High-impact factors</p>
                  <p className="mt-1 text-xs text-zinc-600">
                    You can keep defaults and continue. Add details later in Advanced mode.
                  </p>
                  <div className="mt-3 space-y-3">
                    <Label className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-3 text-sm font-medium text-zinc-700">
                      Canadian study history
                      <Select
                        data-field="canadianStudyLevel"
                        value={form.canadianStudyLevel}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            canadianStudyLevel:
                              event.target.value as FormState["canadianStudyLevel"],
                          }))
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                      >
                        <SelectItem value="none">None / not sure</SelectItem>
                        <SelectItem value="one_or_two_year">One- or two-year credential</SelectItem>
                        <SelectItem value="three_or_more_year">
                          Three-year+ credential or graduate degree
                        </SelectItem>
                      </Select>
                    </Label>
                  </div>
                </div>

              </div>
            ) : (
            <div className="space-y-5">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <p className="text-sm font-semibold text-zinc-800">Work experience</p>
                <p className="mt-1 text-xs text-zinc-600">
                  Use whole-year values. These fields drive core CRS and transferability pathways.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    Canadian work experience (years)
                    <Select
                      data-field="canadianExperienceYears"
                      value={form.canadianExperienceYears}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          canadianExperienceYears: event.target.value,
                        }))
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                    >
                      {CANADIAN_EXPERIENCE_OPTIONS.map((value) => (
                        <SelectItem key={`canadian-exp-${value}`} value={value}>
                          {value}
                        </SelectItem>
                      ))}
                    </Select>
                    {errorByField.canadianExperienceYears && (
                      <span className="text-xs text-red-700">
                        {errorByField.canadianExperienceYears}
                      </span>
                    )}
                  </Label>

                  <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                    Foreign work experience (years)
                    <Select
                      data-field="foreignExperienceYears"
                      value={form.foreignExperienceYears}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          foreignExperienceYears: event.target.value,
                        }))
                      }
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                    >
                      {FOREIGN_EXPERIENCE_OPTIONS.map((value) => (
                        <SelectItem key={`foreign-exp-${value}`} value={value}>
                          {value}
                        </SelectItem>
                      ))}
                    </Select>
                    {errorByField.foreignExperienceYears && (
                      <span className="text-xs text-red-700">
                        {errorByField.foreignExperienceYears}
                      </span>
                    )}
                  </Label>

                  {spouseIsAccompanying && (
                    <div className="sm:col-span-2">
                      {!showSpouseExperienceDetails ? (
                        <div className="space-y-3 rounded-lg border border-zinc-200 bg-white p-3">
                          <Button
                            type="button"
                            onClick={() => setShowSpouseExperienceDetails(true)}
                            variant="outline"
                            size="sm"
                            className="rounded-lg"
                          >
                            Add spouse experience
                          </Button>
                          <p className="text-xs text-zinc-600">
                            Spouse Canadian experience is currently skipped (default: 0 years).
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-lg border border-zinc-200 bg-white p-3">
                          <div className="mb-3 flex flex-wrap gap-2">
                            <Button
                              type="button"
                              onClick={() => {
                                resetSpouseExperienceToDefault();
                                setShowSpouseExperienceDetails(false);
                              }}
                              variant="outline"
                              size="sm"
                              className="rounded-lg"
                            >
                              Skip spouse experience
                            </Button>
                          </div>
                          <Label className="flex flex-col gap-2 text-sm font-medium text-zinc-700">
                            Spouse Canadian work experience (optional)
                            <Select
                              data-field="spouseCanadianExperienceYears"
                              value={form.spouseCanadianExperienceYears}
                              onChange={(event) =>
                                setForm((prev) => ({
                                  ...prev,
                                  spouseCanadianExperienceYears: event.target.value,
                                }))
                              }
                              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                            >
                              {CANADIAN_EXPERIENCE_OPTIONS.map((value) => (
                                <SelectItem key={`spouse-exp-${value}`} value={value}>
                                  {value}
                                </SelectItem>
                              ))}
                            </Select>
                            <span className="text-xs text-zinc-500">
                              Optional. Keep 0 if spouse has no Canadian work experience.
                            </span>
                            {errorByField.spouseCanadianExperienceYears && (
                              <span className="text-xs text-red-700">
                                {errorByField.spouseCanadianExperienceYears}
                              </span>
                            )}
                          </Label>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                  <div className="rounded-xl border border-red-100 bg-red-50/40 p-4">
                    <p className="text-sm font-semibold text-zinc-800">High-impact factors</p>
                    <div className="mt-3 space-y-3">
                      <BooleanChoiceField
                        label="Provincial nomination"
                        fieldKey="hasProvincialNomination"
                        value={form.hasProvincialNomination}
                        onChange={(next) =>
                          setForm((prev) => ({
                            ...prev,
                            hasProvincialNomination: next,
                          }))
                        }
                        impactText="Up to +600 points."
                      />

                      <Label className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-3 text-sm font-medium text-zinc-700">
                        Canadian study history
                        <Select
                          data-field="canadianStudyLevel"
                          value={form.canadianStudyLevel}
                          onChange={(event) =>
                            setForm((prev) => ({
                              ...prev,
                              canadianStudyLevel:
                                event.target.value as FormState["canadianStudyLevel"],
                            }))
                          }
                          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 outline-none ring-red-200 focus:ring"
                        >
                          <SelectItem value="none">None</SelectItem>
                          <SelectItem value="one_or_two_year">One- or two-year credential</SelectItem>
                          <SelectItem value="three_or_more_year">
                            Three-year+ credential or graduate degree
                          </SelectItem>
                        </Select>
                        <span className="text-xs text-zinc-500">Potential additional points: +15 or +30.</span>
                      </Label>
                    </div>
                  </div>

                  <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                    <p className="text-sm font-semibold text-zinc-800">Other factors</p>
                    <div className="mt-3 space-y-3">
                      <BooleanChoiceField
                        label="Sibling in Canada"
                        fieldKey="hasSiblingInCanada"
                        value={form.hasSiblingInCanada}
                        onChange={(next) =>
                          setForm((prev) => ({
                            ...prev,
                            hasSiblingInCanada: next,
                          }))
                        }
                        impactText="+15 points."
                      />

                      <BooleanChoiceField
                        label="Skilled trade certificate of qualification"
                        fieldKey="hasTradeCertificate"
                        value={form.hasTradeCertificate}
                        onChange={(next) =>
                          setForm((prev) => ({
                            ...prev,
                            hasTradeCertificate: next,
                          }))
                        }
                        impactText="Up to +50 transferability points."
                        helperText="Trade-certificate transferability depends on language thresholds from your language step."
                      />

                      <BooleanChoiceField
                        label="Valid arranged employment"
                        fieldKey="hasValidJobOffer"
                        value={form.hasValidJobOffer}
                        onChange={(next) =>
                          setForm((prev) => ({
                            ...prev,
                            hasValidJobOffer: next,
                          }))
                        }
                        impactText="Recorded for profile completeness."
                        helperText="Additional points are 0 in this policy-adjusted ruleset (effective March 25, 2025)."
                      />
                    </div>
                  </div>

              </div>
            </div>
            )
          )}

          {((isBasicWizardMode && step === 4) || (!isBasicWizardMode && step === 5)) && (
            <div className="space-y-5">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <div
                  data-field="interestedInProvincialPrograms"
                  className="flex items-start justify-between gap-3 rounded-lg border border-zinc-200 bg-white p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">
                      Include Provincial Program Signals
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                      Keep this on to see province-level likelihood signals in your free results.
                    </p>
                  </div>
                  <Switch
                    id="interested-in-provincial-programs"
                    checked={form.interestedInProvincialPrograms}
                    onCheckedChange={(checked) =>
                      setForm((prev) => ({
                        ...prev,
                        interestedInProvincialPrograms: checked,
                      }))
                    }
                    aria-label="Include provincial program signals"
                  />
                </div>
                {errorByField.interestedInProvincialPrograms && (
                  <p className="mt-2 text-xs text-red-700">
                    {errorByField.interestedInProvincialPrograms}
                  </p>
                )}

                {form.interestedInProvincialPrograms ? (
                  <>
                    <div
                      data-field="preferredProvinces"
                      className="mt-4 grid gap-2 sm:grid-cols-2"
                    >
                      {PROVINCE_OPTIONS.map((province) => (
                        <Label
                          key={`province-step-${province.code}`}
                          className="flex cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700"
                        >
                          <Checkbox
                            checked={form.preferredProvinces.includes(province.code)}
                            onCheckedChange={(checked) =>
                              togglePreferredProvince(province.code, checked)
                            }
                            disabled={
                              !form.preferredProvinces.includes(province.code) &&
                              form.preferredProvinces.length >= 3
                            }
                          />
                          <span>{province.label}</span>
                        </Label>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-zinc-500">
                      Selected: {form.preferredProvinces.length}/3
                    </p>
                    {errorByField.preferredProvinces && (
                      <p className="mt-1 text-xs text-red-700">{errorByField.preferredProvinces}</p>
                    )}

                    <div className="mt-4 rounded-lg border border-zinc-200 bg-white p-3">
                      <BooleanChoiceField
                        label="Open to remote/rural communities"
                        fieldKey="willingToLiveInRemoteAreas"
                        value={form.willingToLiveInRemoteAreas}
                        onChange={(next) =>
                          setForm((prev) => ({
                            ...prev,
                            willingToLiveInRemoteAreas: next,
                          }))
                        }
                        helperText="This controls whether regional-focused provinces appear in your provincial signal list."
                      />
                    </div>
                  </>
                ) : (
                  <p className="mt-4 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700">
                    Provincial signals are currently turned off. Province selection is hidden and
                    provincial cards will not appear in results.
                  </p>
                )}
              </div>
            </div>
          )}

          {!isBasicWizardMode && step === ADVANCED_TOTAL_STEPS && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-zinc-900">Review</h2>
              <p className="text-sm text-zinc-600">
                {isBasicWizardMode
                  ? "This is your final check before generating your first assessment."
                  : "This is your final input check before generating the educational estimate."}
              </p>
              <div className="grid gap-3 lg:grid-cols-2">
                <ReviewSectionCard
                  title="Profile"
                  subtitle="Step 1"
                  editStep={1}
                  editLabel="Edit"
                  onEdit={onEditReviewStep}
                  fields={[
                    { label: "Age", value: reviewForm.age || "-" },
                    {
                      label: "Profession area",
                      value: getProfessionMarketLabel(reviewForm.professionMarketCategory),
                    },
                    ...(!isBasicWizardMode
                      ? [
                    {
                      label: "Marital status",
                      value: reviewForm.maritalStatus
                        ? MARITAL_STATUS_LABELS[reviewForm.maritalStatus]
                        : "-",
                    },
                    ...(reviewForm.maritalStatus === "married"
                      ? [{ label: "Spouse pathway", value: spouseSituationLabel }]
                      : []),
                        ]
                      : []),
                  ]}
                />

                <ReviewSectionCard
                  title="Education"
                  subtitle="Step 2"
                  editStep={2}
                  editLabel="Edit"
                  onEdit={onEditReviewStep}
                  fields={[
                    {
                      label: "Highest education",
                      value: getEducationLevelLabel(reviewForm.educationLevel),
                    },
                    ...(!isBasicWizardMode
                      ? [{
                      label: "ECA status",
                      value: educationCredentialAssessmentStatusLabel,
                    }]
                      : []),
                    ...(spouseIsAccompanying
                      ? [
                          {
                            label: "Spouse education",
                            value: showSpouseEducationDetails
                              ? getEducationLevelLabel(reviewForm.spouseEducationLevel)
                              : "Not provided",
                          },
                        ]
                      : []),
                  ]}
                />

                <ReviewSectionCard
                  title="Language"
                  subtitle="Step 3"
                  editStep={3}
                  editLabel="Edit"
                  onEdit={onEditReviewStep}
                  fields={[
                    {
                      label: "Input format",
                      value: getLanguageInputModeLabel(reviewForm.languageInputMode),
                    },
                    {
                      label: "First language",
                      value: reviewForm.firstLanguageType
                        ? LANGUAGE_TYPE_LABELS[reviewForm.firstLanguageType]
                        : "-",
                    },
                    ...(isReviewExamInputMode
                      ? [
                          {
                            label: "First language exam (S/L/R/W)",
                            value: formatExamAbilityScores(reviewForm.firstLanguageExamScores),
                          },
                          {
                            label: "First language CLB/NCLC",
                            value: reviewForm.firstLanguageOverallClb,
                          },
                        ] : []),
                    {
                      label: "Second language",
                      value: reviewForm.secondLanguageType
                        ? SECOND_LANGUAGE_LABELS[reviewForm.secondLanguageType]
                        : "-",
                    },
                    ...(reviewForm.secondLanguageType === "none"
                      ? []
                      : isReviewExamInputMode
                        ? [
                            {
                              label: "Second language exam (S/L/R/W)",
                              value: formatExamAbilityScores(reviewForm.secondLanguageExamScores),
                            },
                            {
                              label: "Second language CLB/NCLC",
                              value: reviewForm.secondLanguageOverallClb,
                            },
                          ]
                        : []),
                    ...(spouseIsAccompanying
                      ? [
                          {
                            label: "Spouse language",
                            value: showSpouseLanguageDetails
                              ? isReviewExamInputMode
                                ? `Exam ${formatExamAbilityScores(reviewForm.spouseLanguageExamScores)} | CLB ${formatAbilityScores(reviewForm.spouseLanguageScores)}`
                                : reviewForm.spouseLanguageOverallClb
                              : "Not provided",
                          },
                        ]
                      : []),
                  ]}
                />

                <ReviewSectionCard
                  title="Experience And Factors"
                  subtitle="Step 4"
                  editStep={4}
                  editLabel="Edit"
                  onEdit={onEditReviewStep}
                  fields={[
                    {
                      label: "Work experience",
                      value: `${reviewForm.canadianExperienceYears}y Canadian / ${reviewForm.foreignExperienceYears}y foreign`,
                    },
                    ...(spouseIsAccompanying
                      ? [
                          {
                            label: "Spouse Canadian experience",
                            value: showSpouseExperienceDetails
                              ? `${reviewForm.spouseCanadianExperienceYears}y`
                              : "Not provided",
                          },
                        ]
                      : []),
                    ...(!isBasicWizardMode
                      ? [
                          {
                            label: "Provincial nomination",
                            value: reviewForm.hasProvincialNomination ? "Yes" : "No",
                          },
                        ]
                      : []),
                    {
                      label: "Canadian study",
                      value: reviewForm.canadianStudyLevel
                        ? CANADIAN_STUDY_LEVEL_LABELS[reviewForm.canadianStudyLevel]
                        : "-",
                    },
                    {
                      label: "Sibling / Trade / Job offer",
                      value: `${reviewForm.hasSiblingInCanada ? "Yes" : "No"} / ${reviewForm.hasTradeCertificate ? "Yes" : "No"} / ${reviewForm.hasValidJobOffer ? "Yes" : "No"}`,
                    },
                  ]}
                />

                <ReviewSectionCard
                  title="Provincial Preferences"
                  subtitle="Step 5"
                  editStep={5}
                  editLabel="Edit"
                  onEdit={onEditReviewStep}
                  fields={[
                    {
                      label: "Include provincial signals",
                      value: reviewForm.interestedInProvincialPrograms ? "Yes" : "No",
                    },
                    ...(reviewForm.interestedInProvincialPrograms
                      ? [
                          {
                            label: "Preferred provinces",
                            value: getProvincePreferenceSummary(reviewForm.preferredProvinces),
                          },
                          {
                            label: "Remote/rural willingness",
                            value: reviewForm.willingToLiveInRemoteAreas ? "Yes" : "No",
                          },
                        ]
                      : [
                          {
                            label: "Signal settings",
                            value: "Provincial signals disabled",
                          },
                        ]),
                  ]}
                />
              </div>

              {Object.keys(errorByField).length > 0 && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {Object.entries(errorByField).map(([field, message]) => (
                    <p key={field}>
                      {getFieldLabel(field)}: {message}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {serverError && (
            <p
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              role="status"
              aria-live="polite"
            >
              {serverError}
            </p>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={onBack}
              disabled={step === 1 || isLoading}
              variant="outline"
              className="rounded-lg"
            >
              Back
            </Button>

            {step < currentTotalSteps ? (
              <Button
                type="button"
                onClick={onNext}
                disabled={isLoading}
                className="rounded-lg"
              >
                Continue
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => void onCalculate("manual")}
                disabled={isLoading}
                className="rounded-lg"
              >
                {isLoading
                  ? "Calculating..."
                  : isBasicWizardMode
                    ? "Get First Assessment"
                    : "Calculate CRS Estimate"}
              </Button>
            )}

            <Button
              type="button"
              onClick={onReset}
              disabled={isLoading}
              variant="ghost"
              className="rounded-lg text-zinc-700"
            >
              Reset
            </Button>
          </div>
        </section>

        {result && (
          <section
            ref={resultSectionRef}
            className="order-2 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-zinc-900">
                  {isBasicAssessmentResult
                    ? "Your First Assessment"
                    : "Your Comprehensive Ranking System (CRS) Result"}
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  {isBasicAssessmentResult
                    ? "Educational first assessment only. Not legal advice and not a guarantee."
                    : "Educational estimate only. Not legal advice and not a guarantee."}
                </p>
              </div>
            </div>

            <div
              className={`mt-4 rounded-xl border p-4 sm:p-5 ${
                tierUiConfig ? tierUiConfig.panelClassName : "border-zinc-200 bg-zinc-50"
              }`}
            >
              {isBasicAssessmentResult && basicAssessmentCopy ? (
                <div className="space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-600">
                    First Assessment Outcome
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-2xl font-semibold text-zinc-900">{basicAssessmentCopy.title}</p>
                    {tierUiConfig ? (
                      <div className={`inline-flex items-center gap-2 ${tierUiConfig.rowClassName} rounded-full px-2.5 py-1`}>
                        <span className="text-xs font-medium text-zinc-700">Competitiveness tier</span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${tierUiConfig.badgeClassName}`}
                        >
                          <span className={`h-2 w-2 rounded-full ${tierUiConfig.dotClassName}`} />
                          {tierUiConfig.label}
                        </span>
                      </div>
                    ) : null}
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
                        {result.total}
                      </p>
                    </div>
                    {tierUiConfig ? (
                      <div className={`inline-flex items-center gap-2 ${tierUiConfig.rowClassName} rounded-full px-2.5 py-1`}>
                        <span className="text-xs font-medium text-zinc-700">Competitiveness tier</span>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${tierUiConfig.badgeClassName}`}
                        >
                          <span className={`h-2 w-2 rounded-full ${tierUiConfig.dotClassName}`} />
                          {tierUiConfig.label}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      { label: "Core Human Capital", value: result.breakdown.coreHumanCapital },
                      { label: "Spouse Factors", value: result.breakdown.spouseFactors },
                      { label: "Skill Transferability", value: result.breakdown.skillTransferability },
                      { label: "Additional Factors", value: result.breakdown.additionalFactors },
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

            {shouldShowProvincialSignals ? (
              <Collapsible
                open={isProvincialSignalsOpen}
                onOpenChange={setIsProvincialSignalsOpen}
                className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4"
              >
              <CollapsibleTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto w-full justify-start px-0 py-0 text-sm font-medium text-zinc-800 hover:bg-transparent"
                >
                  Provincial likelihood signals
                  <ChevronDown
                    className={cn(
                      "ml-auto h-4 w-4 transition-transform",
                      isProvincialSignalsOpen && "rotate-180",
                    )}
                  />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-3 space-y-3">
                <p className="text-xs text-zinc-600">
                  Educational signals only. These do not confirm program eligibility or guarantee
                  outcomes.
                </p>

                {result.provincialSignals.remoteFilterApplied &&
                result.provincialSignals.filteredOutProvinceCodes.length > 0 ? (
                  <p className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-600">
                    Remote/rural filter applied. Regional-focused provinces hidden:
                    {" "}
                    {result.provincialSignals.filteredOutProvinceCodes
                      .map((code) => PROVINCE_OPTIONS.find((option) => option.code === code)?.label ?? code)
                      .join(", ")}
                    .
                  </p>
                ) : null}

                {result.provincialSignals.signals.length === 0 ? (
                  <p className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700">
                    Provincial signals are unavailable for this older local result snapshot.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {result.provincialSignals.signals.map((signal) => {
                      const isExpanded = expandedProvinceCode === signal.provinceCode;
                      return (
                        <article
                          key={signal.ruleId}
                          className="rounded-lg border border-zinc-200 bg-white p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-zinc-900">{signal.provinceName}</p>
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${getProvincialSignalBadgeClass(signal.level)}`}
                            >
                              {getProvinceSignalLevelLabel(signal.level)}
                            </span>
                          </div>
                          <p className="mt-2 text-xs text-zinc-600">{signal.reason}</p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="mt-2 h-auto px-0 py-0 text-xs font-medium text-zinc-700 hover:bg-transparent"
                            onClick={() => {
                              const nextExpanded = isExpanded ? null : signal.provinceCode;
                              setExpandedProvinceCode(nextExpanded);
                              if (nextExpanded) {
                                trackEvent("province_card_expanded", {
                                  provinceCode: signal.provinceCode,
                                  level: signal.level,
                                  rulesetVersion: result.provincialSignals.rulesetVersion,
                                });
                              }
                            }}
                          >
                            {isExpanded ? "Hide details" : "Show details"}
                          </Button>
                          {isExpanded ? (
                            <p className="mt-2 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs text-zinc-600">
                              {signal.detail}
                            </p>
                          ) : null}
                        </article>
                      );
                    })}
                  </div>
                )}
              </CollapsibleContent>
              </Collapsible>
            ) : null}

            <section className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-semibold text-red-900">Likelihood Analysis</p>
              <p className="mt-1 text-sm text-red-800">
                {isBasicAssessmentResult
                  ? "Get a deeper profile review with practical next steps and personalized guidance."
                  : "Understand how to improve your CRS score, discover the main Provincial Nominee Programs aligned with your profile, and get personalized insights to maximize your eligibility."}
              </p>
              <Button
                type="button"
                onClick={onRequestDetailedAnalysis}
                variant="outline"
                disabled={
                  isSessionLoading || isLoading || isSavingProfile || isRequestingDetailedAnalysis
                }
                className="mt-4 rounded-lg border-red-300 text-red-900 hover:bg-red-100"
              >
                {detailedAnalysisCtaLabel}
              </Button>
              {detailedAnalysisError ? (
                <p className="mt-3 rounded-lg border border-red-300 bg-white px-3 py-2 text-sm text-red-700">
                  {detailedAnalysisError}
                </p>
              ) : null}
            </section>

            {!isBasicAssessmentResult && (
              <Collapsible
                open={isDetailedScoringOpen}
                onOpenChange={setIsDetailedScoringOpen}
                className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4"
              >
                <CollapsibleTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto w-full justify-start px-0 py-0 text-sm font-medium text-zinc-800 hover:bg-transparent"
                  >
                    Detailed scoring breakdown
                    <ChevronDown
                      className={cn(
                        "ml-auto h-4 w-4 transition-transform",
                        isDetailedScoringOpen && "rotate-180",
                      )}
                    />
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-3">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                        Ruleset Version
                      </p>
                      <p className="mt-1 text-sm font-medium text-zinc-800">{result.rulesetVersion}</p>
                    </div>
                    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                        Source Revision Date
                      </p>
                      <p className="mt-1 text-sm font-medium text-zinc-800">
                        {result.sourceRevisionDate}
                      </p>
                    </div>
                    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                        Official Source
                      </p>
                      <a
                        href={result.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block text-sm font-medium text-zinc-800 underline decoration-zinc-400 underline-offset-2 transition hover:text-zinc-700"
                      >
                        IRCC CRS criteria
                      </a>
                    </div>
                  </div>
                  <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-4">
                    <p className="text-sm font-semibold text-zinc-900">Interpretation</p>
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-600">
                      {result.explanation.map((line) => (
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
                        <Fragment key={groupKey}>
                          <div className="rounded-xl border border-zinc-200 bg-white">
                            <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2">
                              <p className="text-sm font-semibold text-zinc-900">
                                {RESULT_GROUP_LABELS[groupKey]}
                              </p>
                            </div>

                            <div className="divide-y divide-zinc-200 sm:hidden">
                              {groupComponents.map((component) => (
                                <article
                                  key={`${groupKey}-mobile-${component.ruleId}`}
                                  className="space-y-2 p-3"
                                >
                                  <p className="text-sm font-medium text-zinc-800">{component.label}</p>
                                  <p className="text-sm font-semibold text-zinc-900">
                                    {component.points > 0 ? `+${component.points}` : component.points}
                                  </p>
                                </article>
                              ))}
                            </div>

                            <div className="hidden sm:block">
                              <Table className="w-full table-fixed border-collapse text-sm">
                                <TableHeader className="bg-zinc-100 text-left text-zinc-700">
                                  <TableRow>
                                    <TableHead className="w-[84%] px-3 py-2 font-medium">
                                      Component
                                    </TableHead>
                                    <TableHead className="w-[16%] px-3 py-2 text-right font-medium">
                                      Points
                                    </TableHead>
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
                        </Fragment>
                      );
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )}

            <div className="mt-4">
              <Button
                type="button"
                onClick={onSaveProfile}
                disabled={isSessionLoading || isSavingProfile || isLoading || isRequestingDetailedAnalysis}
                className="rounded-lg"
              >
                {isSavingProfile
                  ? "Saving..."
                  : sessionUser
                    ? "Save this profile"
                    : "Sign in to save profile"}
              </Button>
            </div>

            {saveFeedback && (
              <p
                className={`mt-3 rounded-lg border px-3 py-2 text-sm ${
                  saveFeedback.tone === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : saveFeedback.tone === "info"
                      ? "border-zinc-200 bg-zinc-50 text-zinc-700"
                      : "border-red-200 bg-red-50 text-red-700"
                }`}
                role="status"
                aria-live="polite"
              >
                {saveFeedback.message}
                {lastSavedProfileId && saveFeedback.tone === "success" ? (
                  <>
                    {" "}
                    <Link href="/saved-profiles" className="font-medium underline underline-offset-2">
                      View saved profiles
                    </Link>
                    .
                  </>
                ) : null}
              </p>
            )}

            {isProfileTitleModalOpen ? (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/35 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="profile-title-modal-heading"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) {
                    closeProfileTitleModal();
                  }
                }}
              >
                <div
                  className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl"
                  onMouseDown={(event) => {
                    event.stopPropagation();
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p
                        id="profile-title-modal-heading"
                        className="text-base font-semibold text-zinc-900"
                      >
                        Saved profile title
                      </p>
                      <p className="mt-1 text-sm text-zinc-500">
                        Optional. Leave it blank to use the suggested title.
                      </p>
                    </div>
                    <p className="text-xs text-zinc-500">
                      {profileSaveLabelDraft.length}/{PROFILE_LABEL_MAX_LENGTH}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2">
                    <Label htmlFor="profile-save-label-modal" className="sr-only">
                      Saved profile title
                    </Label>
                    <Input
                      id="profile-save-label-modal"
                      ref={profileSaveLabelInputRef}
                      value={profileSaveLabelDraft}
                      onChange={(event) => {
                        setProfileSaveLabelDraft(event.target.value);
                      }}
                      onBlur={() => {
                        setProfileSaveLabelDraft((currentValue) =>
                          currentValue.trim().replace(/\s+/g, " "),
                        );
                      }}
                      placeholder={suggestedProfileLabel}
                      maxLength={PROFILE_LABEL_MAX_LENGTH}
                    />
                    <p className="text-xs text-zinc-500">
                      Suggested title: <span className="font-medium text-zinc-700">{suggestedProfileLabel}</span>
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setProfileSaveLabelDraft("");
                      }}
                      disabled={!hasCustomProfileSaveLabelDraft}
                    >
                      Use suggestion
                    </Button>
                    <div className="flex items-center gap-2">
                      <Button type="button" variant="outline" onClick={closeProfileTitleModal}>
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        onClick={() => {
                          void confirmSaveProfile();
                        }}
                      >
                        Save profile
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </section>
        )}

      </main>
    </div>
  );
}
