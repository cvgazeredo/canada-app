import {
  CANADIAN_STUDY_LEVELS,
  EDUCATION_LEVELS,
  EDUCATION_CREDENTIAL_ASSESSMENT_STATUSES,
  LANGUAGE_EVIDENCE_SOURCES,
  LANGUAGE_INPUT_MODES,
  LANGUAGE_TYPES,
  MARITAL_STATUSES,
  PROFESSION_MARKET_CATEGORIES,
  PROVINCE_CODES,
  SECOND_LANGUAGE_TYPES,
  SPOUSE_SITUATIONS,
  type AbilityScores,
  type CrsInput,
  type LanguageInputEvidence,
  type ValidationError,
  type ValidationResult,
} from "@/lib/crs/types";

const MIN_AGE = 17;
const MIN_LANGUAGE_SCORE = 0;
const MAX_LANGUAGE_SCORE = 10;
const MIN_CANADIAN_EXPERIENCE = 0;
const MAX_CANADIAN_EXPERIENCE = 5;
const MIN_FOREIGN_EXPERIENCE = 0;
const MAX_FOREIGN_EXPERIENCE = 10;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

function parseStringEnum<T extends readonly string[]>(
  value: unknown,
  allowedValues: T,
): T[number] | null {
  if (typeof value !== "string") {
    return null;
  }

  return allowedValues.includes(value) ? (value as T[number]) : null;
}

function requireExamRawScores(
  factorInput: unknown,
  factorFieldPrefix: string,
  scoreFieldPrefix: string,
  errors: ValidationError[],
): void {
  const abilities = ["speaking", "listening", "reading", "writing"] as const;

  if (!isPlainObject(factorInput)) {
    for (const ability of abilities) {
      errors.push({
        field: `${scoreFieldPrefix}.${ability}`,
        message: "Enter a valid exam score for this ability.",
      });
    }
    return;
  }

  const exam = factorInput.exam;
  if (!isPlainObject(exam)) {
    for (const ability of abilities) {
      errors.push({
        field: `${scoreFieldPrefix}.${ability}`,
        message: "Enter a valid exam score for this ability.",
      });
    }
    return;
  }

  if (typeof exam.examType !== "string" || exam.examType.trim() === "") {
    errors.push({
      field: `${factorFieldPrefix}.exam.examType`,
      message: "Exam type must be provided for exam input mode.",
    });
  }

  const rawScores = exam.rawScores;
  if (!isPlainObject(rawScores)) {
    for (const ability of abilities) {
      errors.push({
        field: `${scoreFieldPrefix}.${ability}`,
        message: "Enter a valid exam score for this ability.",
      });
    }
    return;
  }

  for (const ability of abilities) {
    const value = rawScores[ability];
    if (value === null || value === undefined) {
      errors.push({
        field: `${scoreFieldPrefix}.${ability}`,
        message: "This exam score is required in exam mode.",
      });
      continue;
    }

    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      errors.push({
        field: `${scoreFieldPrefix}.${ability}`,
        message: "Enter a valid exam score for this ability.",
      });
    }
  }
}

function validateAbilityScores(
  input: unknown,
  fieldPrefix: string,
  errors: ValidationError[],
): AbilityScores | null {
  if (!isPlainObject(input)) {
    errors.push({
      field: fieldPrefix,
      message: `${fieldPrefix} must be provided as an object.`,
    });
    return null;
  }

  const fields = ["speaking", "listening", "reading", "writing"] as const;
  const output: Partial<AbilityScores> = {};

  for (const field of fields) {
    const value = input[field];
    if (!isInteger(value) || value < MIN_LANGUAGE_SCORE || value > MAX_LANGUAGE_SCORE) {
      errors.push({
        field: `${fieldPrefix}.${field}`,
        message: `${fieldPrefix}.${field} must be an integer between ${MIN_LANGUAGE_SCORE} and ${MAX_LANGUAGE_SCORE}.`,
      });
      continue;
    }

    output[field] = value;
  }

  if (fields.some((field) => output[field] === undefined)) {
    return null;
  }

  return output as AbilityScores;
}

export function validateCrsInput(input: unknown): ValidationResult {
  if (!isPlainObject(input)) {
    return {
      ok: false,
      errors: [{ field: "payload", message: "Input payload must be an object." }],
    };
  }

  const errors: ValidationError[] = [];

  const age = input.age;
  if (!isInteger(age) || age < MIN_AGE) {
    errors.push({
      field: "age",
      message: `Age must be an integer that is at least ${MIN_AGE}.`,
    });
  }

  const maritalStatus = parseStringEnum(input.maritalStatus, MARITAL_STATUSES);
  if (!maritalStatus) {
    errors.push({
      field: "maritalStatus",
      message: "Marital status must be either single or married.",
    });
  }

  const spouseSituation = parseStringEnum(input.spouseSituation, SPOUSE_SITUATIONS);
  if (!spouseSituation) {
    errors.push({
      field: "spouseSituation",
      message:
        "Select a valid spouse pathway: not applicable (single), accompanying, or not accompanying / citizen / permanent resident (PR).",
    });
  }

  if (maritalStatus === "single" && spouseSituation && spouseSituation !== "none") {
    errors.push({
      field: "spouseSituation",
      message: "Single applicants must use spouse situation 'none'.",
    });
  }

  if (
    maritalStatus === "married" &&
    spouseSituation &&
    spouseSituation === "none"
  ) {
    errors.push({
      field: "spouseSituation",
      message: "Married applicants must select an eligible spouse situation.",
    });
  }

  const educationLevel = parseStringEnum(input.educationLevel, EDUCATION_LEVELS);
  if (!educationLevel) {
    errors.push({
      field: "educationLevel",
      message: "Education level is invalid.",
    });
  }

  const educationCredentialAssessmentStatus = parseStringEnum(
    input.educationCredentialAssessmentStatus,
    EDUCATION_CREDENTIAL_ASSESSMENT_STATUSES,
  );
  if (!educationCredentialAssessmentStatus) {
    errors.push({
      field: "educationCredentialAssessmentStatus",
      message:
        "ECA status must be not_required, has_valid_eca, or no_valid_eca_or_pending.",
    });
  }

  const canadianExperienceYears = input.canadianExperienceYears;
  if (
    !isInteger(canadianExperienceYears) ||
    canadianExperienceYears < MIN_CANADIAN_EXPERIENCE ||
    canadianExperienceYears > MAX_CANADIAN_EXPERIENCE
  ) {
    errors.push({
      field: "canadianExperienceYears",
      message:
        "Canadian work experience must be an integer between 0 and 5 years.",
    });
  }

  const foreignExperienceYears = input.foreignExperienceYears;
  if (
    !isInteger(foreignExperienceYears) ||
    foreignExperienceYears < MIN_FOREIGN_EXPERIENCE ||
    foreignExperienceYears > MAX_FOREIGN_EXPERIENCE
  ) {
    errors.push({
      field: "foreignExperienceYears",
      message: "Foreign work experience must be an integer between 0 and 10 years.",
    });
  }

  const firstLanguageType = parseStringEnum(input.firstLanguageType, LANGUAGE_TYPES);
  if (!firstLanguageType) {
    errors.push({
      field: "firstLanguageType",
      message: "First official language must be english or french.",
    });
  }

  const secondLanguageType = parseStringEnum(
    input.secondLanguageType,
    SECOND_LANGUAGE_TYPES,
  );
  if (!secondLanguageType) {
    errors.push({
      field: "secondLanguageType",
      message: "Second language selection is invalid.",
    });
  }

  if (
    firstLanguageType &&
    secondLanguageType &&
    secondLanguageType !== "none" &&
    secondLanguageType === firstLanguageType
  ) {
    errors.push({
      field: "secondLanguageType",
      message: "Second official language must be different from first official language.",
    });
  }

  const firstLanguageScores = validateAbilityScores(
    input.firstLanguageScores,
    "firstLanguageScores",
    errors,
  );

  const secondLanguageScores = validateAbilityScores(
    input.secondLanguageScores,
    "secondLanguageScores",
    errors,
  );

  const spouseEducationLevel = parseStringEnum(
    input.spouseEducationLevel,
    EDUCATION_LEVELS,
  );
  if (!spouseEducationLevel) {
    errors.push({
      field: "spouseEducationLevel",
      message: "Spouse education level is invalid.",
    });
  }

  const spouseLanguageScores = validateAbilityScores(
    input.spouseLanguageScores,
    "spouseLanguageScores",
    errors,
  );

  const spouseCanadianExperienceYears = input.spouseCanadianExperienceYears;
  if (
    !isInteger(spouseCanadianExperienceYears) ||
    spouseCanadianExperienceYears < MIN_CANADIAN_EXPERIENCE ||
    spouseCanadianExperienceYears > MAX_CANADIAN_EXPERIENCE
  ) {
    errors.push({
      field: "spouseCanadianExperienceYears",
      message:
        "Spouse Canadian experience must be an integer between 0 and 5 years.",
    });
  }

  if (typeof input.hasTradeCertificate !== "boolean") {
    errors.push({
      field: "hasTradeCertificate",
      message: "Trade certificate selection is required.",
    });
  }

  if (typeof input.hasValidJobOffer !== "boolean") {
    errors.push({
      field: "hasValidJobOffer",
      message: "Job offer selection is required.",
    });
  }

  if (typeof input.hasProvincialNomination !== "boolean") {
    errors.push({
      field: "hasProvincialNomination",
      message: "Provincial nomination selection is required.",
    });
  }

  if (typeof input.hasSiblingInCanada !== "boolean") {
    errors.push({
      field: "hasSiblingInCanada",
      message: "Sibling-in-Canada selection is required.",
    });
  }

  const canadianStudyLevel = parseStringEnum(
    input.canadianStudyLevel,
    CANADIAN_STUDY_LEVELS,
  );
  if (!canadianStudyLevel) {
    errors.push({
      field: "canadianStudyLevel",
      message: "Canadian study level is invalid.",
    });
  }

  const professionMarketCategory = parseStringEnum(
    input.professionMarketCategory,
    PROFESSION_MARKET_CATEGORIES,
  );
  if (!professionMarketCategory) {
    errors.push({
      field: "professionMarketCategory",
      message: "Select a valid profession category.",
    });
  }

  const interestedInProvincialPrograms = input.interestedInProvincialPrograms;
  if (typeof interestedInProvincialPrograms !== "boolean") {
    errors.push({
      field: "interestedInProvincialPrograms",
      message: "Provincial-interest selection is required.",
    });
  }

  const preferredProvincesRaw = input.preferredProvinces;
  const preferredProvinces: CrsInput["preferredProvinces"] = [];
  if (!Array.isArray(preferredProvincesRaw)) {
    errors.push({
      field: "preferredProvinces",
      message: "Preferred provinces must be provided as an array.",
    });
  } else {
    const seen = new Set<CrsInput["preferredProvinces"][number]>();
    for (let index = 0; index < preferredProvincesRaw.length; index += 1) {
      const value = parseStringEnum(preferredProvincesRaw[index], PROVINCE_CODES);
      if (!value) {
        errors.push({
          field: `preferredProvinces.${index}`,
          message: "Select a valid province or territory.",
        });
        continue;
      }

      if (seen.has(value)) {
        errors.push({
          field: `preferredProvinces.${index}`,
          message: "Duplicate provinces are not allowed.",
        });
        continue;
      }

      seen.add(value);
      preferredProvinces.push(value);
    }

    if (preferredProvincesRaw.length > 3) {
      errors.push({
        field: "preferredProvinces",
        message: "Select up to 3 preferred provinces or territories.",
      });
    }
  }

  const willingToLiveInRemoteAreas = input.willingToLiveInRemoteAreas;
  if (typeof willingToLiveInRemoteAreas !== "boolean") {
    errors.push({
      field: "willingToLiveInRemoteAreas",
      message: "Remote/rural willingness selection is required.",
    });
  }

  if (
    maritalStatus &&
    spouseSituation &&
    (maritalStatus === "single" || spouseSituation !== "accompanying")
  ) {
    if (spouseCanadianExperienceYears !== 0) {
      errors.push({
        field: "spouseCanadianExperienceYears",
        message:
          "Spouse Canadian experience must be 0 when spouse is not accompanying.",
      });
    }
  }

  const languageInputEvidenceRaw = input.languageInputEvidence;
  let languageInputEvidence: LanguageInputEvidence | null = null;
  if (!isPlainObject(languageInputEvidenceRaw)) {
    errors.push({
      field: "languageInputEvidence",
      message: "Language input evidence is required.",
    });
  } else {
    const inputMode = parseStringEnum(
      languageInputEvidenceRaw.inputMode,
      LANGUAGE_INPUT_MODES,
    );

    if (!inputMode) {
      errors.push({
        field: "languageInputEvidence.inputMode",
        message: "Language input mode is invalid.",
      });
    } else if (inputMode === "exam") {
      requireExamRawScores(
        languageInputEvidenceRaw.firstLanguage,
        "languageInputEvidence.firstLanguage",
        "firstLanguageScores",
        errors,
      );

      if (secondLanguageType && secondLanguageType !== "none") {
        requireExamRawScores(
          languageInputEvidenceRaw.secondLanguage,
          "languageInputEvidence.secondLanguage",
          "secondLanguageScores",
          errors,
        );
      }

      if (maritalStatus && spouseSituation === "accompanying") {
        const spouseLanguage = languageInputEvidenceRaw.spouseLanguage;
        if (!isPlainObject(spouseLanguage)) {
          errors.push({
            field: "languageInputEvidence.spouseLanguage",
            message: "Spouse language evidence is invalid.",
          });
        } else {
          const spouseSource = parseStringEnum(
            spouseLanguage.source,
            LANGUAGE_EVIDENCE_SOURCES,
          );

          if (spouseSource === "exam") {
            requireExamRawScores(
              spouseLanguage,
              "languageInputEvidence.spouseLanguage",
              "spouseLanguageScores",
              errors,
            );
          }
        }
      }
    }

    languageInputEvidence = languageInputEvidenceRaw as LanguageInputEvidence;
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const data: CrsInput = {
    age: age as number,
    maritalStatus: maritalStatus as CrsInput["maritalStatus"],
    spouseSituation: spouseSituation as CrsInput["spouseSituation"],
    educationLevel: educationLevel as CrsInput["educationLevel"],
    educationCredentialAssessmentStatus:
      educationCredentialAssessmentStatus as CrsInput["educationCredentialAssessmentStatus"],
    canadianExperienceYears: canadianExperienceYears as number,
    foreignExperienceYears: foreignExperienceYears as number,
    firstLanguageType: firstLanguageType as CrsInput["firstLanguageType"],
    firstLanguageScores: firstLanguageScores as AbilityScores,
    secondLanguageType: secondLanguageType as CrsInput["secondLanguageType"],
    secondLanguageScores: secondLanguageScores as AbilityScores,
    spouseEducationLevel: spouseEducationLevel as CrsInput["spouseEducationLevel"],
    spouseLanguageScores: spouseLanguageScores as AbilityScores,
    spouseCanadianExperienceYears: spouseCanadianExperienceYears as number,
    hasTradeCertificate: input.hasTradeCertificate as boolean,
    hasValidJobOffer: input.hasValidJobOffer as boolean,
    hasProvincialNomination: input.hasProvincialNomination as boolean,
    hasSiblingInCanada: input.hasSiblingInCanada as boolean,
    canadianStudyLevel: canadianStudyLevel as CrsInput["canadianStudyLevel"],
    professionMarketCategory:
      professionMarketCategory as CrsInput["professionMarketCategory"],
    interestedInProvincialPrograms: interestedInProvincialPrograms as boolean,
    preferredProvinces,
    willingToLiveInRemoteAreas: willingToLiveInRemoteAreas as boolean,
    languageInputEvidence: languageInputEvidence as LanguageInputEvidence,
  };

  return {
    ok: true,
    data,
  };
}
