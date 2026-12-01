/** Inline sign-in form validation. Pure; messages are shown verbatim. */

export type AuthMode = "sign_in" | "create";

export const MIN_PASSWORD_LENGTH = 8;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return "Enter your email address.";
  return EMAIL.test(v) ? null : "Enter a valid email address, like name@example.com.";
}

export function validatePassword(value: string, mode: AuthMode): string | null {
  if (!value) return "Enter your password.";
  if (mode === "create" && value.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  return null;
}
