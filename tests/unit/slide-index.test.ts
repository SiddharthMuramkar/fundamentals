import { describe, expect, it } from "vitest";
import { parseSlides } from "@/lib/slides/parse";
import { getSlide, loadSlideIndex, pickSlides } from "@/lib/slides/load";

const SAMPLE = `# Foundations of Finance — Slides

## Contents

1. [Session 7: Bonds](#session-7)

<a id="session-7"></a>

## Session 7: Valuing A Contractual Claim (Bonds)

### 7.0 SESSION 7: VALUING A CONTRACTUAL CLAIM (BONDS)

_(title slide)_

### 7.1 The nature of contractual claims

- First bullet.

  - Nested bullet with **bold**.

### 7.10 Pricing a bond with default risk

Line one.

---

<a id="session-8"></a>

## Session 8: Equity

### 8.1 Equity
Body.
`;

describe("parseSlides (SLIDES.md -> N.M index)", () => {
  const index = parseSlides(SAMPLE);

  it("keys every Slide by its N.M ref, keeping 7.10 distinct from 7.1", () => {
    expect(Object.keys(index)).toEqual(["7.0", "7.1", "7.10", "8.1"]);
  });

  it("keeps the title and the verbatim excerpt, stopping at the next heading, rule or anchor", () => {
    expect(index["7.1"]).toEqual({
      ref: "7.1",
      title: "The nature of contractual claims",
      excerpt: "- First bullet.\n\n  - Nested bullet with **bold**.",
    });
    expect(index["7.10"].excerpt).toBe("Line one.");
    expect(index["8.1"].excerpt).toBe("Body.");
  });
});

describe("loadSlideIndex (the real SLIDES.md)", () => {
  const index = loadSlideIndex();

  it("indexes all 148 Slides", () => {
    expect(Object.keys(index)).toHaveLength(148);
  });

  it("returns Slide 7.5 verbatim", () => {
    const s = getSlide("7.5")!;
    expect(s.title).toBe("Bond Convexity");
    expect(s.excerpt).toContain("Percentage change in price = +9.06%");
    expect(s.excerpt.endsWith("This asymmetric response to interest rate changes is called convexity.")).toBe(true);
  });

  it("picks a client-sized subset, by Session or by refs", () => {
    expect(Object.keys(pickSlides({ session: 7 }))).toHaveLength(13);
    expect(Object.keys(pickSlides({ refs: ["7.3", "7.5"] }))).toEqual(["7.3", "7.5"]);
    expect(() => pickSlides({ refs: ["7.99"] })).toThrow(/7\.99/);
  });
});
