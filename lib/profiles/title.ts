export const PROFILE_LABEL_MAX_LENGTH = 80;

export function normalizeProfileLabelInput(input: string): string {
  return input.trim().replace(/\s+/g, " ");
}

export function sanitizeProfileLabel(input: unknown, fallback: string): string {
  if (typeof input !== "string") {
    return fallback;
  }

  const normalized = normalizeProfileLabelInput(input);
  if (normalized.length === 0) {
    return fallback;
  }

  return normalized.slice(0, PROFILE_LABEL_MAX_LENGTH);
}
