import { describe, expect, it } from "vitest";
import { resolveTheme } from "@/lib/theme";

describe("resolveTheme (first-paint theme choice)", () => {
  it("defaults to dark when nothing is stored and the OS has no light preference", () => {
    expect(resolveTheme(null, false)).toBe("dark");
  });

  it("respects an OS light preference on first visit", () => {
    expect(resolveTheme(null, true)).toBe("light");
  });

  it("a stored choice wins over the OS preference", () => {
    expect(resolveTheme("dark", true)).toBe("dark");
    expect(resolveTheme("light", false)).toBe("light");
  });

  it("ignores junk in storage", () => {
    expect(resolveTheme("purple", false)).toBe("dark");
    expect(resolveTheme("", true)).toBe("light");
  });
});
