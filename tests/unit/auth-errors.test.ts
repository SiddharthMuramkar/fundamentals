import { describe, expect, it } from "vitest";
import { describeAuthError } from "@/lib/auth/errors";

/** Clerk FAPI error bodies look like `{ errors: [{ code, message, long_message }] }`. */
const fapi = (code: string, extra: Record<string, unknown> = {}) => ({
  errors: [{ code, message: `raw ${code}`, long_message: `Raw long ${code}`, ...extra }],
});

/** The banner copy, or "(invite-only)". */
const message = (err: unknown) => {
  const f = describeAuthError(err);
  return f.kind === "banner" ? f.message : "(invite-only)";
};

describe("describeAuthError (Clerk error → what the sign-in form shows)", () => {
  it("maps an allowlist rejection to the invite-only state", () => {
    expect(describeAuthError(fapi("not_allowed_access")).kind).toBe("invite_only");
  });

  it("maps Invite-only sign-up mode (ADR 0003) to the invite-only state too", () => {
    expect(describeAuthError(fapi("sign_up_mode_restricted")).kind).toBe("invite_only");
    expect(describeAuthError(fapi("sign_up_restricted_waitlist")).kind).toBe("invite_only");
  });

  it("reads codes from a thrown ClerkAPIResponseError-like object", () => {
    const err = Object.assign(new Error("x"), { errors: [{ code: "not_allowed_access", message: "m" }] });
    expect(describeAuthError(err).kind).toBe("invite_only");
  });

  it("reads a bare ClerkError code", () => {
    expect(describeAuthError({ code: "form_password_incorrect", message: "m" })).toEqual({
      kind: "banner",
      message: "That email and password don't match. Try again or use a magic link.",
    });
  });

  it("gives human copy for wrong credentials and unknown accounts", () => {
    expect(message(fapi("form_identifier_not_found"))).toBe(
      "We couldn't find an account with that email.",
    );
    expect(message(fapi("form_password_incorrect"))).toMatch(/don't match/);
  });

  it("explains a breached password", () => {
    expect(message(fapi("form_password_pwned"))).toMatch(/data breach/);
    expect(message(fapi("form_password_compromised"))).toMatch(/data breach/);
  });

  it("says an existing account should sign in instead", () => {
    expect(message(fapi("form_identifier_exists"))).toBe(
      "An account with that email already exists. Sign in instead.",
    );
  });

  it("falls back to Clerk's long message for codes without our copy", () => {
    expect(describeAuthError(fapi("some_new_code"))).toEqual({ kind: "banner", message: "Raw long some_new_code" });
  });

  it("falls back to generic copy for things that aren't Clerk errors", () => {
    expect(describeAuthError(new TypeError("Failed to fetch"))).toEqual({
      kind: "banner",
      message: "Something went wrong signing you in. Please try again.",
    });
    expect(describeAuthError(undefined).kind).toBe("banner");
  });

  it("invite-only wins when it is one of several errors", () => {
    const body = { errors: [{ code: "form_param_nil" }, { code: "not_allowed_access" }] };
    expect(describeAuthError(body).kind).toBe("invite_only");
  });
});
