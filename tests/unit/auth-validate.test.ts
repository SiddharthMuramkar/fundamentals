import { describe, expect, it } from "vitest";
import { validateEmail, validatePassword } from "@/lib/auth/validate";

describe("validateEmail", () => {
  it("accepts a normal address (surrounding spaces ignored)", () => {
    expect(validateEmail("ada@example.com")).toBeNull();
    expect(validateEmail("  ada.l+fin@uni.ac.uk ")).toBeNull();
  });

  it("asks for an email when empty", () => {
    expect(validateEmail("   ")).toBe("Enter your email address.");
  });

  it("rejects malformed addresses", () => {
    for (const bad of ["ada", "ada@", "@example.com", "ada@example", "ada @example.com", "ada@@example.com"]) {
      expect(validateEmail(bad), bad).toBe("Enter a valid email address, like name@example.com.");
    }
  });
});

describe("validatePassword", () => {
  it("only requires a password to be present when signing in", () => {
    expect(validatePassword("", "sign_in")).toBe("Enter your password.");
    expect(validatePassword("short", "sign_in")).toBeNull();
  });

  it("requires at least 8 characters when creating an account", () => {
    expect(validatePassword("", "create")).toBe("Enter your password.");
    expect(validatePassword("1234567", "create")).toBe("Use at least 8 characters.");
    expect(validatePassword("12345678", "create")).toBeNull();
  });
});
