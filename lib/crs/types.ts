export const CRS_RULESET_VERSION = "crs_v2_2026_02_22";
export const CRS_SOURCE_REVISION_DATE = "2025-08-21";
export const CRS_SOURCE_URL =
  "https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/check-score/crs-criteria.html";

export const MARITAL_STATUSES = ["single", "married"] as const;
export type MaritalStatus = (typeof MARITAL_STATUSES)[number];

export const SPOUSE_SITUATIONS = [
  "none",
  "accompanying",
  "non_accompanying_or_citizen_or_pr",
] as const;
export type SpouseSituation = (typeof SPOUSE_SITUATIONS)[number];

export const LANGUAGE_TYPES = ["english", "french"] as const;
export type LanguageType = (typeof LANGUAGE_TYPES)[number];

export const SECOND_LANGUAGE_TYPES = ["none", ...LANGUAGE_TYPES] as const;
export type SecondLanguageType = (typeof SECOND_LANGUAGE_TYPES)[number];

export const LANGUAGE_INPUT_MODES = ["self_assessment", "benchmark", "exam"] as const;
export type LanguageInputMode = (typeof LANGUAGE_INPUT_MODES)[number];

export const LANGUAGE_EVIDENCE_SOURCES = [
  "self_assessment",
  "benchmark",
  "exam",
  "not_provided",
] as const;
export type LanguageEvidenceSource = (typeof LANGUAGE_EVIDENCE_SOURCES)[number];

export const EDUCATION_LEVELS = [
  "less_than_secondary",
  "secondary",
  "one_year_post_secondary",
  "two_year_post_secondary",
  "bachelors_or_three_year",
  "two_or_more_credentials",
  "masters_or_professional",
  "doctoral",
] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export const EDUCATION_CREDENTIAL_ASSESSMENT_STATUSES = [
  "not_required",
  "has_valid_eca",
  "no_valid_eca_or_pending",
] as const;
export type EducationCredentialAssessmentStatus =
  (typeof EDUCATION_CREDENTIAL_ASSESSMENT_STATUSES)[number];

export const CANADIAN_STUDY_LEVELS = [
  "none",
  "one_or_two_year",
  "three_or_more_year",
] as const;
export type CanadianStudyLevel = (typeof CANADIAN_STUDY_LEVELS)[number];

export const PROFESSION_MARKET_CATEGORIES = [
  "healthcare_social_services",
  "stem",
  "trades",
  "agriculture_agri_food",
  "education",
  "other_or_not_sure",
] as const;
export type ProfessionMarketCategory = (typeof PROFESSION_MARKET_CATEGORIES)[number];

export const PROVINCE_CODES = [
  "ab",
  "bc",
  "mb",
  "nb",
  "nl",
  "ns",
  "nt",
  "nu",
  "on",
  "pe",
  "qc",
  "sk",
  "yt",
] as const;
export type ProvinceCode = (typeof PROVINCE_CODES)[number];

export type AbilityScores = {
  speaking: number;
  listening: number;
  reading: number;
  writing: number;
};

export type NullableAbilityScores = {
  speaking: number | null;
  listening: number | null;
  reading: number | null;
  writing: number | null;
};

export type LanguageExamEvidence = {
  examType: string;
  rawScores: NullableAbilityScores;
  convertedClbScores: AbilityScores;
};

export type LanguageFactorEvidence = {
  languageType: LanguageType | "none";
  source: LanguageEvidenceSource;
  selfAssessmentLevel: string | null;
  overallClb: number;
  exam: LanguageExamEvidence | null;
};

export type LanguageInputEvidence = {
  inputMode: LanguageInputMode;
  firstLanguage: LanguageFactorEvidence;
  secondLanguage: LanguageFactorEvidence;
  spouseLanguage: LanguageFactorEvidence;
};

export type CrsInput = {
  age: number;
  maritalStatus: MaritalStatus;
  spouseSituation: SpouseSituation;
  educationLevel: EducationLevel;
  educationCredentialAssessmentStatus: EducationCredentialAssessmentStatus;
  canadianExperienceYears: number;
  foreignExperienceYears: number;
  firstLanguageType: LanguageType;
  firstLanguageScores: AbilityScores;
  secondLanguageType: SecondLanguageType;
  secondLanguageScores: AbilityScores;
  spouseEducationLevel: EducationLevel;
  spouseLanguageScores: AbilityScores;
  spouseCanadianExperienceYears: number;
  hasTradeCertificate: boolean;
  hasValidJobOffer: boolean;
  hasProvincialNomination: boolean;
  hasSiblingInCanada: boolean;
  canadianStudyLevel: CanadianStudyLevel;
  professionMarketCategory: ProfessionMarketCategory;
  interestedInProvincialPrograms: boolean;
  preferredProvinces: ProvinceCode[];
  willingToLiveInRemoteAreas: boolean;
  languageInputEvidence: LanguageInputEvidence;
};

export type CrsBreakdown = {
  coreHumanCapital: number;
  spouseFactors: number;
  skillTransferability: number;
  additionalFactors: number;
};

export type CompetitivenessTier = "high" | "moderate" | "low";

export type CrsComponent = {
  ruleId: string;
  label: string;
  points: number;
};

export type Step4ContributionItem = {
  ruleId: string;
  label: string;
  points: number;
  reason: string;
  group: "experience" | "transferability" | "additional";
};

export type Step4Contribution = {
  totalRawLinkedPoints: number;
  transferabilityCappedTotal: number;
  transferabilityCapApplied: boolean;
  items: Step4ContributionItem[];
};

export type ProvincialSignalLevel = "high" | "moderate" | "low" | "unlikely";

export type ProvincialSignal = {
  ruleId: string;
  provinceCode: ProvinceCode;
  provinceName: string;
  level: ProvincialSignalLevel;
  reason: string;
  detail: string;
};

export type ProvincialSignalsResult = {
  rulesetVersion: string;
  remoteFilterApplied: boolean;
  filteredOutProvinceCodes: ProvinceCode[];
  signals: ProvincialSignal[];
};

export type CrsResult = {
  rulesetVersion: string;
  sourceRevisionDate: string;
  sourceUrl: string;
  total: number;
  breakdown: CrsBreakdown;
  competitivenessTier: CompetitivenessTier;
  components: CrsComponent[];
  explanation: string[];
  languageInputEvidence: LanguageInputEvidence;
  step4Contribution: Step4Contribution;
  provincialSignals: ProvincialSignalsResult;
};

export type ValidationError = {
  field: string;
  message: string;
};

export type ValidationResult =
  | {
      ok: true;
      data: CrsInput;
    }
  | {
      ok: false;
      errors: ValidationError[];
    };
