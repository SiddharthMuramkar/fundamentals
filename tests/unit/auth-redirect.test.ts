import { describe, expect, it } from "vitest";
import { safeRedirect } from "@/lib/auth/client";

describe("safeRedirect (post-sign-in destination)", () => {
  it("defaults to the Lesson screen", () => {
    expect(safeRedirect(null)).toBe("/lesson/7");
    expect(safeRedirect("")).toBe("/lesson/7");
  });

  it("keeps same-site paths", () => {
    expect(safeRedirect("/lesson/3")).toBe("/lesson/3");
    expect(safeRedirect("/lesson/3?step=2")).toBe("/lesson/3?step=2");
  });

  it("refuses off-site targets", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "lesson/3"]) {
      expect(safeRedirect(bad), bad).toBe("/lesson/7");
    }
  });
});
