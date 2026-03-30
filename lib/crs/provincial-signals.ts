import type {
  CompetitivenessTier,
  CrsInput,
  ProfessionMarketCategory,
  ProvinceCode,
  ProvincialSignal,
  ProvincialSignalLevel,
  ProvincialSignalsResult,
} from "@/lib/crs/types";

export const PROVINCIAL_SIGNALS_RULESET_VERSION = "provincial_v1_2026_03_08";

export const PROVINCE_OPTIONS: Array<{ code: ProvinceCode; label: string }> = [
  { code: "ab", label: "Alberta" },
  { code: "bc", label: "British Columbia" },
  { code: "mb", label: "Manitoba" },
  { code: "nb", label: "New Brunswick" },
  { code: "nl", label: "Newfoundland and Labrador" },
  { code: "ns", label: "Nova Scotia" },
  { code: "nt", label: "Northwest Territories" },
  { code: "nu", label: "Nunavut" },
  { code: "on", label: "Ontario" },
  { code: "pe", label: "Prince Edward Island" },
  { code: "qc", label: "Quebec" },
  { code: "sk", label: "Saskatchewan" },
  { code: "yt", label: "Yukon" },
];

const PROVINCE_LABELS: Record<ProvinceCode, string> = PROVINCE_OPTIONS.reduce(
  (acc, option) => {
    acc[option.code] = option.label;
    return acc;
  },
  {} as Record<ProvinceCode, string>,
);

const TIER_BASE_SCORE: Record<CompetitivenessTier, number> = {
  high: 3,
  moderate: 2,
  low: 1,
};

const REMOTE_REGIONAL_WEIGHTED_PROVINCES = new Set<ProvinceCode>([
  "mb",
  "nb",
  "nl",
  "ns",
  "nt",
  "nu",
  "pe",
  "sk",
  "yt",
]);

const PROFESSION_WEIGHT_BY_PROVINCE: Record<ProfessionMarketCategory, ProvinceCode[]> = {
  healthcare_social_services: ["ab", "bc", "mb", "nb", "nl", "ns", "on", "pe", "qc", "sk"],
  stem: ["ab", "bc", "nb", "ns", "on", "qc"],
  trades: ["ab", "mb", "nb", "nl", "ns", "on", "sk", "yt"],
  agriculture_agri_food: ["ab", "mb", "nb", "pe", "sk"],
  education: ["ab", "bc", "nb", "ns", "on", "qc"],
  other_or_not_sure: [],
};

function toSignalLevel(score: number): ProvincialSignalLevel {
  if (score >= 5) {
    return "high";
  }
  if (score >= 3) {
    return "moderate";
  }
  if (score >= 2) {
    return "low";
  }
  return "unlikely";
}

function levelWeight(level: ProvincialSignalLevel): number {
  if (level === "high") {
    return 4;
  }
  if (level === "moderate") {
    return 3;
  }
  if (level === "low") {
    return 2;
  }
  return 1;
}

function hasProfessionWeight(
  profession: ProfessionMarketCategory,
  provinceCode: ProvinceCode,
): boolean {
  return PROFESSION_WEIGHT_BY_PROVINCE[profession].includes(provinceCode);
}

export function getProvinceLabel(code: ProvinceCode): string {
  return PROVINCE_LABELS[code];
}

export function getProvinceSignalLevelLabel(level: ProvincialSignalLevel): string {
  if (level === "high") {
    return "High";
  }
  if (level === "moderate") {
    return "Moderate";
  }
  if (level === "low") {
    return "Low";
  }
  return "Unlikely";
}

export function buildEmptyProvincialSignalsResult(): ProvincialSignalsResult {
  return {
    rulesetVersion: PROVINCIAL_SIGNALS_RULESET_VERSION,
    remoteFilterApplied: false,
    filteredOutProvinceCodes: [],
    signals: [],
  };
}

export function calculateProvincialSignals(
  input: CrsInput,
  competitivenessTier: CompetitivenessTier,
): ProvincialSignalsResult {
  if (!input.interestedInProvincialPrograms) {
    return {
      rulesetVersion: PROVINCIAL_SIGNALS_RULESET_VERSION,
      remoteFilterApplied: false,
      filteredOutProvinceCodes: [],
      signals: [],
    };
  }

  const preferredSet = new Set(input.preferredProvinces);
  const filteredOutProvinceCodes: ProvinceCode[] = [];
  const signals: ProvincialSignal[] = [];

  for (const option of PROVINCE_OPTIONS) {
    const isRemoteRegionalWeighted = REMOTE_REGIONAL_WEIGHTED_PROVINCES.has(option.code);
    if (!input.willingToLiveInRemoteAreas && isRemoteRegionalWeighted) {
      filteredOutProvinceCodes.push(option.code);
      continue;
    }

    let score = TIER_BASE_SCORE[competitivenessTier];
    const reasonParts = [
      `Base signal starts from your current competitiveness tier (${competitivenessTier}).`,
    ];
    const detailParts = [
      `Tier baseline used: ${competitivenessTier}.`,
    ];

    if (hasProfessionWeight(input.professionMarketCategory, option.code)) {
      score += 1;
      reasonParts.push("Your profession area adds weight in this educational signal model.");
      detailParts.push(
        "Profession-category weighting added based on your selected profession area.",
      );
    }

    if (preferredSet.has(option.code)) {
      score += 1;
      reasonParts.push("You selected this province as a preference.");
      detailParts.push("Preference boost applied because this province is in your selected list.");
    }

    if (isRemoteRegionalWeighted && input.willingToLiveInRemoteAreas) {
      score += 1;
      reasonParts.push("Your remote/rural willingness increases this province signal.");
      detailParts.push(
        "Remote/rural willingness weighting applied for this province group.",
      );
    }

    const normalizedScore = Math.max(0, Math.min(5, score));
    const level = toSignalLevel(normalizedScore);
    const reason = reasonParts.slice(0, 2).join(" ");
    const detail = `${detailParts.join(" ")} Signal levels are educational and do not confirm program eligibility.`;

    signals.push({
      ruleId: `provincial_v1.${option.code}`,
      provinceCode: option.code,
      provinceName: option.label,
      level,
      reason,
      detail,
    });
  }

  signals.sort((a, b) => {
    const weightDiff = levelWeight(b.level) - levelWeight(a.level);
    if (weightDiff !== 0) {
      return weightDiff;
    }
    return a.provinceName.localeCompare(b.provinceName);
  });

  return {
    rulesetVersion: PROVINCIAL_SIGNALS_RULESET_VERSION,
    remoteFilterApplied: !input.willingToLiveInRemoteAreas,
    filteredOutProvinceCodes,
    signals,
  };
}
