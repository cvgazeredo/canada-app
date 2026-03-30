"use server";

import { hashPassword, validatePasswordStrength } from "@/lib/auth/password";
import {
  createUserWithPassword,
  findUserByEmail,
  setUserPasswordHash,
} from "@/lib/data/store";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SignupActionState = {
  ok: boolean;
  email: string;
  redirectTo: string;
  error: string;
  status: number | null;
};

function sanitizeRedirectPath(input: string): string {
  if (!input.startsWith("/")) {
    return "/";
  }
  if (input.startsWith("//")) {
    return "/";
  }
  return input;
}

function getFormString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function signupAction(
  _prevState: SignupActionState,
  formData: FormData,
): Promise<SignupActionState> {
  const normalizedEmail = getFormString(formData, "email").trim().toLowerCase();
  const normalizedPassword = getFormString(formData, "password");
  const redirectTo = sanitizeRedirectPath(getFormString(formData, "redirectTo").trim() || "/");

  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return {
      ok: false,
      email: normalizedEmail,
      redirectTo,
      error: "Please provide a valid email address.",
      status: 400,
    };
  }

  const passwordError = validatePasswordStrength(normalizedPassword);
  if (passwordError) {
    return {
      ok: false,
      email: normalizedEmail,
      redirectTo,
      error: passwordError,
      status: 400,
    };
  }

  const existingUser = await findUserByEmail(normalizedEmail);
  if (existingUser?.passwordHash) {
    return {
      ok: false,
      email: normalizedEmail,
      redirectTo,
      error: "An account with this email already exists. Please sign in.",
      status: 409,
    };
  }

  const passwordHash = hashPassword(normalizedPassword);
  const user = existingUser
    ? await setUserPasswordHash(existingUser.id, passwordHash)
    : await createUserWithPassword(normalizedEmail, passwordHash);

  return {
    ok: true,
    email: user.email,
    redirectTo,
    error: "",
    status: 200,
  };
}
