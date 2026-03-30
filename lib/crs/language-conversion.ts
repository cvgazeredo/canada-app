export type LanguageAbility = "speaking" | "listening" | "reading" | "writing";

export type EnglishExamType = "ielts_general" | "celpip_general" | "pte_core";
export type FrenchExamType = "tef_canada" | "tcf_canada";
export type LanguageExamType = EnglishExamType | FrenchExamType;
export type LanguageInputMode = "self_assessment" | "benchmark" | "exam";
export type LanguageSelfAssessmentLevel =
  | "not_provided"
  | "starter"
  | "intermediate"
  | "advanced"
  | "expert";

export type LanguageTypeForExam = "english" | "french";

type ThresholdRow = {
  min: number;
  clb: number;
};

type ThresholdMap = Record<LanguageAbility, ThresholdRow[]>;

type ExamOption = {
  value: LanguageExamType;
  label: string;
};

type ExamInputConfig = {
  min: number;
  max?: number;
  step: number;
  suffix: string;
  helperText: string;
};

type SelfAssessmentOption = {
  value: LanguageSelfAssessmentLevel;
  label: string;
  description: string;
  clb: number;
};

const IELTS_THRESHOLDS: ThresholdMap = {
  // Source: IRCC language equivalency tables.
  listening: [
    { min: 8.5, clb: 10 },
    { min: 8.0, clb: 9 },
    { min: 7.5, clb: 8 },
    { min: 6.0, clb: 7 },
    { min: 5.5, clb: 6 },
    { min: 5.0, clb: 5 },
    { min: 4.5, clb: 4 },
  ],
  reading: [
    { min: 8.0, clb: 10 },
    { min: 7.0, clb: 9 },
    { min: 6.5, clb: 8 },
    { min: 6.0, clb: 7 },
    { min: 5.0, clb: 6 },
    { min: 4.0, clb: 5 },
    { min: 3.5, clb: 4 },
  ],
  writing: [
    { min: 7.5, clb: 10 },
    { min: 7.0, clb: 9 },
    { min: 6.5, clb: 8 },
    { min: 6.0, clb: 7 },
    { min: 5.5, clb: 6 },
    { min: 5.0, clb: 5 },
    { min: 4.0, clb: 4 },
  ],
  speaking: [
    { min: 7.5, clb: 10 },
    { min: 7.0, clb: 9 },
    { min: 6.5, clb: 8 },
    { min: 6.0, clb: 7 },
    { min: 5.5, clb: 6 },
    { min: 5.0, clb: 5 },
    { min: 4.0, clb: 4 },
  ],
};

const CELPIP_THRESHOLDS: ThresholdMap = {
  speaking: [
    { min: 10, clb: 10 },
    { min: 9, clb: 9 },
    { min: 8, clb: 8 },
    { min: 7, clb: 7 },
    { min: 6, clb: 6 },
    { min: 5, clb: 5 },
    { min: 4, clb: 4 },
  ],
  listening: [
    { min: 10, clb: 10 },
    { min: 9, clb: 9 },
    { min: 8, clb: 8 },
    { min: 7, clb: 7 },
    { min: 6, clb: 6 },
    { min: 5, clb: 5 },
    { min: 4, clb: 4 },
  ],
  reading: [
    { min: 10, clb: 10 },
    { min: 9, clb: 9 },
    { min: 8, clb: 8 },
    { min: 7, clb: 7 },
    { min: 6, clb: 6 },
    { min: 5, clb: 5 },
    { min: 4, clb: 4 },
  ],
  writing: [
    { min: 10, clb: 10 },
    { min: 9, clb: 9 },
    { min: 8, clb: 8 },
    { min: 7, clb: 7 },
    { min: 6, clb: 6 },
    { min: 5, clb: 5 },
    { min: 4, clb: 4 },
  ],
};

const PTE_THRESHOLDS: ThresholdMap = {
  reading: [
    { min: 88, clb: 10 },
    { min: 78, clb: 9 },
    { min: 69, clb: 8 },
    { min: 60, clb: 7 },
    { min: 51, clb: 6 },
    { min: 42, clb: 5 },
    { min: 33, clb: 4 },
    { min: 24, clb: 3 },
  ],
  writing: [
    { min: 90, clb: 10 },
    { min: 88, clb: 9 },
    { min: 79, clb: 8 },
    { min: 69, clb: 7 },
    { min: 60, clb: 6 },
    { min: 51, clb: 5 },
    { min: 41, clb: 4 },
    { min: 32, clb: 3 },
  ],
  listening: [
    { min: 89, clb: 10 },
    { min: 82, clb: 9 },
    { min: 71, clb: 8 },
    { min: 60, clb: 7 },
    { min: 50, clb: 6 },
    { min: 39, clb: 5 },
    { min: 28, clb: 4 },
    { min: 18, clb: 3 },
  ],
  speaking: [
    { min: 89, clb: 10 },
    { min: 84, clb: 9 },
    { min: 76, clb: 8 },
    { min: 68, clb: 7 },
    { min: 59, clb: 6 },
    { min: 51, clb: 5 },
    { min: 42, clb: 4 },
    { min: 34, clb: 3 },
  ],
};

// For Express Entry, IRCC instructs using TEF equivalency aligned to the previous chart.
const TEF_THRESHOLDS: ThresholdMap = {
  reading: [
    { min: 263, clb: 10 },
    { min: 248, clb: 9 },
    { min: 233, clb: 8 },
    { min: 207, clb: 7 },
    { min: 181, clb: 6 },
    { min: 151, clb: 5 },
    { min: 121, clb: 4 },
  ],
  writing: [
    { min: 393, clb: 10 },
    { min: 371, clb: 9 },
    { min: 349, clb: 8 },
    { min: 310, clb: 7 },
    { min: 271, clb: 6 },
    { min: 226, clb: 5 },
    { min: 181, clb: 4 },
  ],
  listening: [
    { min: 316, clb: 10 },
    { min: 298, clb: 9 },
    { min: 280, clb: 8 },
    { min: 249, clb: 7 },
    { min: 217, clb: 6 },
    { min: 181, clb: 5 },
    { min: 145, clb: 4 },
  ],
  speaking: [
    { min: 393, clb: 10 },
    { min: 371, clb: 9 },
    { min: 349, clb: 8 },
    { min: 310, clb: 7 },
    { min: 271, clb: 6 },
    { min: 226, clb: 5 },
    { min: 181, clb: 4 },
  ],
};

const TCF_THRESHOLDS: ThresholdMap = {
  reading: [
    { min: 549, clb: 10 },
    { min: 524, clb: 9 },
    { min: 499, clb: 8 },
    { min: 453, clb: 7 },
    { min: 406, clb: 6 },
    { min: 375, clb: 5 },
    { min: 342, clb: 4 },
  ],
  writing: [
    { min: 16, clb: 10 },
    { min: 14, clb: 9 },
    { min: 12, clb: 8 },
    { min: 10, clb: 7 },
    { min: 7, clb: 6 },
    { min: 6, clb: 5 },
    { min: 4, clb: 4 },
  ],
  listening: [
    { min: 549, clb: 10 },
    { min: 523, clb: 9 },
    { min: 503, clb: 8 },
    { min: 458, clb: 7 },
    { min: 398, clb: 6 },
    { min: 369, clb: 5 },
    { min: 331, clb: 4 },
  ],
  speaking: [
    { min: 16, clb: 10 },
    { min: 14, clb: 9 },
    { min: 12, clb: 8 },
    { min: 10, clb: 7 },
    { min: 7, clb: 6 },
    { min: 6, clb: 5 },
    { min: 4, clb: 4 },
  ],
};

const EXAM_THRESHOLDS: Record<LanguageExamType, ThresholdMap> = {
  ielts_general: IELTS_THRESHOLDS,
  celpip_general: CELPIP_THRESHOLDS,
  pte_core: PTE_THRESHOLDS,
  tef_canada: TEF_THRESHOLDS,
  tcf_canada: TCF_THRESHOLDS,
};

export const ENGLISH_EXAM_OPTIONS: ExamOption[] = [
  { value: "ielts_general", label: "IELTS General Training" },
  { value: "celpip_general", label: "CELPIP-General" },
  { value: "pte_core", label: "PTE Core" },
];

export const FRENCH_EXAM_OPTIONS: ExamOption[] = [
  { value: "tef_canada", label: "TEF Canada" },
  { value: "tcf_canada", label: "TCF Canada" },
];

export const ALL_EXAM_OPTIONS: ExamOption[] = [
  ...ENGLISH_EXAM_OPTIONS,
  ...FRENCH_EXAM_OPTIONS,
];

const EXAM_INPUT_CONFIG: Record<LanguageExamType, ExamInputConfig> = {
  ielts_general: {
    min: 0,
    max: 9,
    step: 0.5,
    suffix: "IELTS band score",
    helperText: "Use IELTS General Training band scores (decimals such as 6.5 are supported).",
  },
  celpip_general: {
    min: 1,
    max: 12,
    step: 1,
    suffix: "CELPIP score",
    helperText: "Use CELPIP-General ability scores.",
  },
  pte_core: {
    min: 0,
    max: 90,
    step: 1,
    suffix: "PTE score",
    helperText: "Use PTE Core ability scores.",
  },
  tef_canada: {
    min: 0,
    step: 1,
    suffix: "TEF score",
    helperText: "Use TEF Canada ability scores. For Express Entry, TEF mapping follows IRCC EE equivalency guidance.",
  },
  tcf_canada: {
    min: 0,
    step: 1,
    suffix: "TCF score",
    helperText: "Use TCF Canada ability scores.",
  },
};

export const LANGUAGE_SELF_ASSESSMENT_OPTIONS: SelfAssessmentOption[] = [
  {
    value: "not_provided",
    label: "Not sure / skip",
    description: "Use a conservative default while you estimate.",
    clb: 0,
  },
  {
    value: "starter",
    label: "Starter",
    description: "Basic communication only.",
    clb: 4,
  },
  {
    value: "intermediate",
    label: "Intermediate",
    description: "Can handle common daily/work scenarios.",
    clb: 6,
  },
  {
    value: "advanced",
    label: "Advanced",
    description: "Strong independent language use.",
    clb: 8,
  },
  {
    value: "expert",
    label: "Expert",
    description: "Near-fluent professional communication.",
    clb: 10,
  },
];

export function getExamInputConfig(examType: LanguageExamType): ExamInputConfig {
  return EXAM_INPUT_CONFIG[examType];
}

export function defaultExamTypeForLanguage(
  languageType: LanguageTypeForExam,
): LanguageExamType {
  return languageType === "french" ? "tef_canada" : "ielts_general";
}

export function isExamTypeCompatibleWithLanguage(
  examType: LanguageExamType,
  languageType: LanguageTypeForExam,
): boolean {
  if (languageType === "english") {
    return examType === "ielts_general" || examType === "celpip_general" || examType === "pte_core";
  }

  return examType === "tef_canada" || examType === "tcf_canada";
}

export function getExamTypeOptionsForLanguage(
  languageType: LanguageTypeForExam,
): ExamOption[] {
  return languageType === "french" ? FRENCH_EXAM_OPTIONS : ENGLISH_EXAM_OPTIONS;
}

export function convertExamScoreToClb(
  examType: LanguageExamType,
  ability: LanguageAbility,
  rawScore: string,
): number | null {
  if (rawScore.trim() === "") {
    return null;
  }

  const numericScore = Number(rawScore);
  if (!Number.isFinite(numericScore)) {
    return null;
  }

  const thresholds = EXAM_THRESHOLDS[examType][ability];
  for (const row of thresholds) {
    if (numericScore >= row.min) {
      return row.clb;
    }
  }

  return 0;
}

export function clbFromSelfAssessment(level: LanguageSelfAssessmentLevel): number {
  return LANGUAGE_SELF_ASSESSMENT_OPTIONS.find((option) => option.value === level)?.clb ?? 4;
}
