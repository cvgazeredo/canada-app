import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const PASSWORD_MIN_LENGTH = 8;
const SCRYPT_KEY_LENGTH = 64;

function toBase64(input: Buffer): string {
  return input.toString("base64");
}

function fromBase64(input: string): Buffer {
  return Buffer.from(input, "base64");
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  return null;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const derivedKey = scryptSync(password, salt, SCRYPT_KEY_LENGTH);
  return `scrypt:${toBase64(salt)}:${toBase64(derivedKey)}`;
}

export function verifyPassword(password: string, encodedHash: string): boolean {
  const [algorithm, saltB64, hashB64] = encodedHash.split(":");
  if (algorithm !== "scrypt" || !saltB64 || !hashB64) {
    return false;
  }

  try {
    const salt = fromBase64(saltB64);
    const expectedHash = fromBase64(hashB64);
    const derivedKey = scryptSync(password, salt, expectedHash.length);

    if (derivedKey.length !== expectedHash.length) {
      return false;
    }

    return timingSafeEqual(derivedKey, expectedHash);
  } catch {
    return false;
  }
}
