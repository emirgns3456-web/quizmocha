import type { AuthError } from "@supabase/supabase-js";
import type { TranslationKey } from "@/lib/i18n";

/**
 * Maps the Supabase Auth error onto a friendly, localized message. Supabase
 * has used both stable `code` values and human-readable messages over time,
 * so both are checked.
 */
export function authErrorKey(error: AuthError): TranslationKey {
  const code = (error as AuthError & { code?: string }).code ?? "";
  const message = (error.message ?? "").toLowerCase();

  if (
    code === "invalid_credentials" ||
    message.includes("invalid login credentials")
  ) {
    return "invalidCredentials";
  }
  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    message.includes("already registered") ||
    message.includes("already been registered")
  ) {
    return "emailInUse";
  }
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "emailNotConfirmed";
  }
  if (
    code === "weak_password" ||
    message.includes("password should be") ||
    message.includes("password is too short")
  ) {
    return "passwordTooShort";
  }
  if (
    code === "validation_failed" ||
    message.includes("invalid email") ||
    message.includes("unable to validate email") ||
    message.includes("is invalid")
  ) {
    return "invalidEmail";
  }
  return "authGenericError";
}

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

export function isValidUsername(value: string): boolean {
  return USERNAME_RE.test(value);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value);
}
