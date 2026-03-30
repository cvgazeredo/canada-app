import {
  CRS_RULESET_VERSION,
  CRS_SOURCE_REVISION_DATE,
  CRS_SOURCE_URL,
  type AbilityScores,
  type CompetitivenessTier,
  type CrsComponent,
  type CrsInput,
  type CrsResult,
  type EducationLevel,
  type Step4Contribution,
} from "@/lib/crs/types";
import { calculateProvincialSignals } from "@/lib/crs/provincial-signals";

function hasAccompanyingSpouse(input: CrsInput): boolean {
  return input.maritalStatus === "married" && input.spouseSituation === "accompanying";
}

function scoreAge(age: number, spouseIsAccompanying: boolean): number {
  if (age <= 17) {
    return 0;
  }
  if (age >= 45) {
    return 0;
  }

  if (!spouseIsAccompanying) {
    const noSpouseMap: Record<number, number> = {
      18: 99,
      19: 105,
      30: 105,
      31: 99,
      32: 94,
      33: 88,
      34: 83,
      35: 77,
      36: 72,
      37: 66,
      38: 61,
      39: 55,
      40: 50,
      41: 39,
      42: 28,
      43: 17,
      44: 6,
    };

    if (age >= 20 && age <= 29) {
      return 110;
    }

    return noSpouseMap[age] ?? 0;
  }

  const spouseMap: Record<number, number> = {
    18: 90,
    19: 95,
    30: 95,
    31: 90,
    32: 85,
    33: 80,
    34: 75,
    35: 70,
    36: 65,
    37: 60,
    38: 55,
    39: 50,
    40: 45,
    41: 35,
    42: 25,
    43: 15,
    44: 5,
  };

  if (age >= 20 && age <= 29) {
    return 100;
  }

  return spouseMap[age] ?? 0;
}

function scoreEducation(educationLevel: EducationLevel, spouseIsAccompanying: boolean): number {
  if (!spouseIsAccompanying) {
    const noSpouseMap: Record<EducationLevel, number> = {
      less_than_secondary: 0,
      secondary: 30,
      one_year_post_secondary: 90,
      two_year_post_secondary: 98,
      bachelors_or_three_year: 120,
      two_or_more_credentials: 128,
      masters_or_professional: 135,
      doctoral: 150,
    };
    return noSpouseMap[educationLevel];
  }

  const spouseMap: Record<EducationLevel, number> = {
    less_than_secondary: 0,
    secondary: 28,
    one_year_post_secondary: 84,
    two_year_post_secondary: 91,
    bachelors_or_three_year: 112,
    two_or_more_credentials: 119,
    masters_or_professional: 126,
    doctoral: 140,
  };

  return spouseMap[educationLevel];
}

function scoreFirstLanguageAbility(clb: number, spouseIsAccompanying: boolean): number {
  // CRS first official language points are assigned per ability by CLB band.
  if (clb <= 3) {
    return 0;
  }
  if (clb <= 5) {
    return 6;
  }
  if (clb === 6) {
    return spouseIsAccompanying ? 8 : 9;
  }
  if (clb === 7) {
    return spouseIsAccompanying ? 16 : 17;
  }
  if (clb === 8) {
    return spouseIsAccompanying ? 22 : 23;
  }
  if (clb === 9) {
    return spouseIsAccompanying ? 29 : 31;
  }
  return spouseIsAccompanying ? 32 : 34;
}

function scoreFirstLanguage(scores: AbilityScores, spouseIsAccompanying: boolean): number {
  return (
    scoreFirstLanguageAbility(scores.speaking, spouseIsAccompanying) +
    scoreFirstLanguageAbility(scores.listening, spouseIsAccompanying) +
    scoreFirstLanguageAbility(scores.reading, spouseIsAccompanying) +
    scoreFirstLanguageAbility(scores.writing, spouseIsAccompanying)
  );
}

function scoreSecondLanguageAbility(clb: number): number {
  if (clb <= 4) {
    return 0;
  }
  if (clb <= 6) {
    return 1;
  }
  if (clb <= 8) {
    return 3;
  }
  return 6;
}

function scoreSecondLanguage(scores: AbilityScores, spouseIsAccompanying: boolean): number {
  const raw =
    scoreSecondLanguageAbility(scores.speaking) +
    scoreSecondLanguageAbility(scores.listening) +
    scoreSecondLanguageAbility(scores.reading) +
    scoreSecondLanguageAbility(scores.writing);

  return Math.min(spouseIsAccompanying ? 22 : 24, raw);
}

function scoreCanadianExperience(years: number, spouseIsAccompanying: boolean): number {
  if (!spouseIsAccompanying) {
    if (years <= 0) {
      return 0;
    }
    if (years === 1) {
      return 40;
    }
    if (years === 2) {
      return 53;
    }
    if (years === 3) {
      return 64;
    }
    if (years === 4) {
      return 72;
    }
    return 80;
  }

  if (years <= 0) {
    return 0;
  }
  if (years === 1) {
    return 35;
  }
  if (years === 2) {
    return 46;
  }
  if (years === 3) {
    return 56;
  }
  if (years === 4) {
    return 63;
  }
  return 70;
}

function scoreSpouseEducation(educationLevel: EducationLevel): number {
  const map: Record<EducationLevel, number> = {
    less_than_secondary: 0,
    secondary: 2,
    one_year_post_secondary: 6,
    two_year_post_secondary: 7,
    bachelors_or_three_year: 8,
    two_or_more_credentials: 9,
    masters_or_professional: 10,
    doctoral: 10,
  };

  return map[educationLevel];
}

function scoreSpouseLanguageAbility(clb: number): number {
  if (clb <= 4) {
    return 0;
  }
  if (clb <= 6) {
    return 1;
  }
  if (clb <= 8) {
    return 3;
  }
  return 5;
}

function scoreSpouseLanguage(scores: AbilityScores): number {
  const raw =
    scoreSpouseLanguageAbility(scores.speaking) +
    scoreSpouseLanguageAbility(scores.listening) +
    scoreSpouseLanguageAbility(scores.reading) +
    scoreSpouseLanguageAbility(scores.writing);

  return Math.min(20, raw);
}

function scoreSpouseCanadianExperience(years: number): number {
  if (years <= 0) {
    return 0;
  }
  if (years === 1) {
    return 5;
  }
  if (years === 2) {
    return 7;
  }
  if (years === 3) {
    return 8;
  }
  if (years === 4) {
    return 9;
  }
  return 10;
}

function allAtLeast(scores: AbilityScores, min: number): boolean {
  return (
    scores.speaking >= min &&
    scores.listening >= min &&
    scores.reading >= min &&
    scores.writing >= min
  );
}

function atLeastOneBelow(scores: AbilityScores, threshold: number): boolean {
  return (
    scores.speaking < threshold ||
    scores.listening < threshold ||
    scores.reading < threshold ||
    scores.writing < threshold
  );
}

function isPostSecondaryOneYearPlus(educationLevel: EducationLevel): boolean {
  return (
    educationLevel === "one_year_post_secondary" ||
    educationLevel === "two_year_post_secondary" ||
    educationLevel === "bachelors_or_three_year"
  );
}

function isTwoPlusCredentialsOrGraduate(educationLevel: EducationLevel): boolean {
  return (
    educationLevel === "two_or_more_credentials" ||
    educationLevel === "masters_or_professional" ||
    educationLevel === "doctoral"
  );
}

function scoreEducationLanguageTransferability(input: CrsInput): number {
  const hasStrongLang = allAtLeast(input.firstLanguageScores, 9);
  const hasMidLang =
    allAtLeast(input.firstLanguageScores, 7) &&
    atLeastOneBelow(input.firstLanguageScores, 9);

  if (isPostSecondaryOneYearPlus(input.educationLevel)) {
    if (hasStrongLang) {
      return 25;
    }
    if (hasMidLang) {
      return 13;
    }
  }

  if (isTwoPlusCredentialsOrGraduate(input.educationLevel)) {
    if (hasStrongLang) {
      return 50;
    }
    if (hasMidLang) {
      return 25;
    }
  }

  return 0;
}

function scoreEducationCanadianExperienceTransferability(input: CrsInput): number {
  if (isPostSecondaryOneYearPlus(input.educationLevel)) {
    if (input.canadianExperienceYears >= 2) {
      return 25;
    }
    if (input.canadianExperienceYears >= 1) {
      return 13;
    }
  }

  if (isTwoPlusCredentialsOrGraduate(input.educationLevel)) {
    if (input.canadianExperienceYears >= 2) {
      return 50;
    }
    if (input.canadianExperienceYears >= 1) {
      return 25;
    }
  }

  return 0;
}

function scoreForeignLanguageTransferability(input: CrsInput): number {
  const hasStrongLang = allAtLeast(input.firstLanguageScores, 9);
  const hasMidLang =
    allAtLeast(input.firstLanguageScores, 7) &&
    atLeastOneBelow(input.firstLanguageScores, 9);

  if (input.foreignExperienceYears >= 3) {
    if (hasStrongLang) {
      return 50;
    }
    if (hasMidLang) {
      return 25;
    }
  }

  if (input.foreignExperienceYears >= 1) {
    if (hasStrongLang) {
      return 25;
    }
    if (hasMidLang) {
      return 13;
    }
  }

  return 0;
}

function scoreForeignCanadianTransferability(input: CrsInput): number {
  if (input.foreignExperienceYears >= 3) {
    if (input.canadianExperienceYears >= 2) {
      return 50;
    }
    if (input.canadianExperienceYears >= 1) {
      return 25;
    }
  }

  if (input.foreignExperienceYears >= 1) {
    if (input.canadianExperienceYears >= 2) {
      return 25;
    }
    if (input.canadianExperienceYears >= 1) {
      return 13;
    }
  }

  return 0;
}

function scoreTradeLanguageTransferability(input: CrsInput): number {
  if (!input.hasTradeCertificate) {
    return 0;
  }

  const clb7All = allAtLeast(input.firstLanguageScores, 7);
  if (clb7All) {
    return 50;
  }

  const clb5All = allAtLeast(input.firstLanguageScores, 5);
  if (clb5All && atLeastOneBelow(input.firstLanguageScores, 7)) {
    return 25;
  }

  return 0;
}

function scoreSkillTransferability(input: CrsInput): {
  total: number;
  components: CrsComponent[];
} {
  const educationLanguage = scoreEducationLanguageTransferability(input);
  const educationCanadianExperience =
    scoreEducationCanadianExperienceTransferability(input);
  const foreignLanguage = scoreForeignLanguageTransferability(input);
  const foreignCanadian = scoreForeignCanadianTransferability(input);
  const tradeLanguage = scoreTradeLanguageTransferability(input);

  const rawTotal =
    educationLanguage +
    educationCanadianExperience +
    foreignLanguage +
    foreignCanadian +
    tradeLanguage;

  const cappedTotal = Math.min(100, rawTotal);

  return {
    total: cappedTotal,
    components: [
      {
        ruleId: "transfer.education_language",
        label: "Education + language transferability",
        points: educationLanguage,
      },
      {
        ruleId: "transfer.education_canadian_experience",
        label: "Education + Canadian experience transferability",
        points: educationCanadianExperience,
      },
      {
        ruleId: "transfer.foreign_language",
        label: "Foreign experience + language transferability",
        points: foreignLanguage,
      },
      {
        ruleId: "transfer.foreign_canadian_experience",
        label: "Foreign experience + Canadian experience transferability",
        points: foreignCanadian,
      },
      {
        ruleId: "transfer.trade_language",
        label: "Trade certificate + language transferability",
        points: tradeLanguage,
      },
      {
        ruleId: "transfer.cap",
        label: "Skill transferability cap",
        points: cappedTotal,
      },
    ],
  };
}

function scoreFrenchAdditional(input: CrsInput): number {
  const frenchScores =
    input.firstLanguageType === "french"
      ? input.firstLanguageScores
      : input.secondLanguageType === "french"
        ? input.secondLanguageScores
        : null;

  if (!frenchScores || !allAtLeast(frenchScores, 7)) {
    return 0;
  }

  const englishScores =
    input.firstLanguageType === "english"
      ? input.firstLanguageScores
      : input.secondLanguageType === "english"
        ? input.secondLanguageScores
        : null;

  if (!englishScores || !allAtLeast(englishScores, 5)) {
    return 25;
  }

  return 50;
}

function scoreCanadianStudyAdditional(level: CrsInput["canadianStudyLevel"]): number {
  if (level === "one_or_two_year") {
    return 15;
  }
  if (level === "three_or_more_year") {
    return 30;
  }
  return 0;
}

function scoreAdditionalFactors(input: CrsInput): {
  total: number;
  components: CrsComponent[];
} {
  const nomination = input.hasProvincialNomination ? 600 : 0;
  const sibling = input.hasSiblingInCanada ? 15 : 0;
  const canadianStudy = scoreCanadianStudyAdditional(input.canadianStudyLevel);
  const french = scoreFrenchAdditional(input);
  const arrangedEmployment = 0;

  const total = nomination + sibling + canadianStudy + french + arrangedEmployment;

  return {
    total,
    components: [
      {
        ruleId: "additional.provincial_nomination",
        label: "Provincial nomination",
        points: nomination,
      },
      {
        ruleId: "additional.sibling_in_canada",
        label: "Sibling in Canada",
        points: sibling,
      },
      {
        ruleId: "additional.canadian_study",
        label: "Canadian study",
        points: canadianStudy,
      },
      {
        ruleId: "additional.french_language",
        label: "French language additional points",
        points: french,
      },
      {
        ruleId: "additional.arranged_employment_removed_2025_03_25",
        label: "Arranged employment (policy-adjusted)",
        points: arrangedEmployment,
      },
    ],
  };
}

function determineTier(total: number): CompetitivenessTier {
  if (total >= 500) {
    return "high";
  }
  if (total >= 430) {
    return "moderate";
  }
  return "low";
}

function pointsByRuleId(components: CrsComponent[]): Record<string, number> {
  return components.reduce<Record<string, number>>((acc, component) => {
    acc[component.ruleId] = component.points;
    return acc;
  }, {});
}

function buildStep4Contribution(
  input: CrsInput,
  spouseIsAccompanying: boolean,
  transferability: { total: number; components: CrsComponent[] },
  additional: { total: number; components: CrsComponent[] },
  canadianExperiencePoints: number,
  spouseCanadianExperiencePoints: number,
): Step4Contribution {
  const transferPoints = pointsByRuleId(transferability.components);
  const additionalPoints = pointsByRuleId(additional.components);

  const transferEducationLanguage = transferPoints["transfer.education_language"] ?? 0;
  const transferEducationCanadian =
    transferPoints["transfer.education_canadian_experience"] ?? 0;
  const transferForeignLanguage = transferPoints["transfer.foreign_language"] ?? 0;
  const transferForeignCanadian =
    transferPoints["transfer.foreign_canadian_experience"] ?? 0;
  const transferTradeLanguage = transferPoints["transfer.trade_language"] ?? 0;

  const rawTransferabilityTotal =
    transferEducationLanguage +
    transferEducationCanadian +
    transferForeignLanguage +
    transferForeignCanadian +
    transferTradeLanguage;

  const items = [
    {
      ruleId: "core.canadian_experience",
      label: "Canadian work experience",
      points: canadianExperiencePoints,
      reason:
        input.canadianExperienceYears > 0
          ? `Counted ${input.canadianExperienceYears} year(s) of Canadian experience.`
          : "No Canadian experience entered.",
      group: "experience" as const,
    },
    {
      ruleId: "spouse.canadian_experience",
      label: "Spouse Canadian work experience",
      points: spouseCanadianExperiencePoints,
      reason: spouseIsAccompanying
        ? input.spouseCanadianExperienceYears > 0
          ? `Counted ${input.spouseCanadianExperienceYears} spouse year(s) of Canadian experience.`
          : "Spouse experience is 0, so spouse experience points are 0."
        : "Spouse not accompanying, so spouse experience points are not applied.",
      group: "experience" as const,
    },
    {
      ruleId: "transfer.education_canadian_experience",
      label: "Education + Canadian experience transferability",
      points: transferEducationCanadian,
      reason:
        transferEducationCanadian > 0
          ? "Triggered by education level combined with Canadian work-experience threshold."
          : "Education/Canadian-experience threshold for this transferability rule not met.",
      group: "transferability" as const,
    },
    {
      ruleId: "transfer.foreign_language",
      label: "Foreign experience + language transferability",
      points: transferForeignLanguage,
      reason:
        transferForeignLanguage > 0
          ? "Triggered by foreign-experience years and first-language threshold combination."
          : "Foreign-experience/language threshold for this transferability rule not met.",
      group: "transferability" as const,
    },
    {
      ruleId: "transfer.foreign_canadian_experience",
      label: "Foreign + Canadian experience transferability",
      points: transferForeignCanadian,
      reason:
        transferForeignCanadian > 0
          ? "Triggered by combined foreign and Canadian experience thresholds."
          : "Foreign/Canadian experience threshold for this transferability rule not met.",
      group: "transferability" as const,
    },
    {
      ruleId: "transfer.trade_language",
      label: "Trade certificate + language transferability",
      points: transferTradeLanguage,
      reason: input.hasTradeCertificate
        ? transferTradeLanguage > 0
          ? "Trade certificate entered and language threshold met."
          : "Trade certificate entered, but language threshold for this transferability rule not met."
        : "No trade certificate entered, so this transferability path is 0.",
      group: "transferability" as const,
    },
    {
      ruleId: "additional.provincial_nomination",
      label: "Provincial nomination",
      points: additionalPoints["additional.provincial_nomination"] ?? 0,
      reason: input.hasProvincialNomination
        ? "Provincial nomination selected."
        : "No provincial nomination selected.",
      group: "additional" as const,
    },
    {
      ruleId: "additional.sibling_in_canada",
      label: "Sibling in Canada",
      points: additionalPoints["additional.sibling_in_canada"] ?? 0,
      reason: input.hasSiblingInCanada
        ? "Sibling in Canada selected."
        : "Sibling in Canada not selected.",
      group: "additional" as const,
    },
    {
      ruleId: "additional.canadian_study",
      label: "Canadian study",
      points: additionalPoints["additional.canadian_study"] ?? 0,
      reason:
        input.canadianStudyLevel === "none"
          ? "No Canadian study selected."
          : "Canadian study level selected.",
      group: "additional" as const,
    },
    {
      ruleId: "additional.arranged_employment_removed_2025_03_25",
      label: "Arranged employment (policy-adjusted)",
      points: additionalPoints["additional.arranged_employment_removed_2025_03_25"] ?? 0,
      reason:
        "Recorded for profile completeness; this rule path is set to 0 in the current policy-adjusted ruleset.",
      group: "additional" as const,
    },
  ];

  const totalRawLinkedPoints = items.reduce((sum, item) => sum + item.points, 0);

  return {
    totalRawLinkedPoints,
    transferabilityCappedTotal: transferability.total,
    transferabilityCapApplied: rawTransferabilityTotal > transferability.total,
    items,
  };
}

export function calculateCrs(input: CrsInput): CrsResult {
  const spouseIsAccompanying = hasAccompanyingSpouse(input);

  const agePoints = scoreAge(input.age, spouseIsAccompanying);
  const educationPoints = scoreEducation(input.educationLevel, spouseIsAccompanying);
  const firstLanguagePoints = scoreFirstLanguage(
    input.firstLanguageScores,
    spouseIsAccompanying,
  );

  const secondLanguagePoints =
    input.secondLanguageType === "none"
      ? 0
      : scoreSecondLanguage(input.secondLanguageScores, spouseIsAccompanying);

  const canadianExperiencePoints = scoreCanadianExperience(
    input.canadianExperienceYears,
    spouseIsAccompanying,
  );

  const coreHumanCapital =
    agePoints +
    educationPoints +
    firstLanguagePoints +
    secondLanguagePoints +
    canadianExperiencePoints;

  const spouseEducationPoints = spouseIsAccompanying
    ? scoreSpouseEducation(input.spouseEducationLevel)
    : 0;
  const spouseLanguagePoints = spouseIsAccompanying
    ? scoreSpouseLanguage(input.spouseLanguageScores)
    : 0;
  const spouseCanadianExperiencePoints = spouseIsAccompanying
    ? scoreSpouseCanadianExperience(input.spouseCanadianExperienceYears)
    : 0;

  const spouseFactors =
    spouseEducationPoints + spouseLanguagePoints + spouseCanadianExperiencePoints;

  const transferability = scoreSkillTransferability(input);
  const additional = scoreAdditionalFactors(input);

  const total =
    coreHumanCapital + spouseFactors + transferability.total + additional.total;
  const competitivenessTier = determineTier(total);

  const explanation = [
    "CRS is calculated using deterministic point tables by factor and spouse pathway.",
    "Skill transferability is capped at 100 points.",
    "Arranged employment points are set to 0 under the policy update effective March 25, 2025.",
  ];

  if (input.educationCredentialAssessmentStatus === "no_valid_eca_or_pending") {
    explanation.push(
      "If your highest education is foreign, a valid ECA is typically required to claim education points.",
    );
  }

  const step4Contribution = buildStep4Contribution(
    input,
    spouseIsAccompanying,
    transferability,
    additional,
    canadianExperiencePoints,
    spouseCanadianExperiencePoints,
  );
  const provincialSignals = calculateProvincialSignals(input, competitivenessTier);

  return {
    rulesetVersion: CRS_RULESET_VERSION,
    sourceRevisionDate: CRS_SOURCE_REVISION_DATE,
    sourceUrl: CRS_SOURCE_URL,
    total,
    breakdown: {
      coreHumanCapital,
      spouseFactors,
      skillTransferability: transferability.total,
      additionalFactors: additional.total,
    },
    competitivenessTier,
    components: [
      {
        ruleId: "core.age",
        label: "Age",
        points: agePoints,
      },
      {
        ruleId: "core.education",
        label: "Education",
        points: educationPoints,
      },
      {
        ruleId: "core.first_official_language",
        label: "First official language",
        points: firstLanguagePoints,
      },
      {
        ruleId: "core.second_official_language",
        label: "Second official language",
        points: secondLanguagePoints,
      },
      {
        ruleId: "core.canadian_experience",
        label: "Canadian work experience",
        points: canadianExperiencePoints,
      },
      {
        ruleId: "spouse.education",
        label: "Spouse education",
        points: spouseEducationPoints,
      },
      {
        ruleId: "spouse.language",
        label: "Spouse language",
        points: spouseLanguagePoints,
      },
      {
        ruleId: "spouse.canadian_experience",
        label: "Spouse Canadian work experience",
        points: spouseCanadianExperiencePoints,
      },
      ...transferability.components,
      ...additional.components,
    ],
    explanation,
    languageInputEvidence: input.languageInputEvidence,
    step4Contribution,
    provincialSignals,
  };
}
