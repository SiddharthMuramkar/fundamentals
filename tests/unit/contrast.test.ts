import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio, mix, readThemeTokens } from "@/lib/contrast";

const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");

describe("contrastRatio (WCAG 2.x)", () => {
  it("matches the reference extremes", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
  });
  it("matches a known mid pair (#777777 on white = 4.48)", () => {
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });
});

describe("readThemeTokens", () => {
  it("reads both themes from globals.css", () => {
    const t = readThemeTokens(css);
    expect(t.dark.paper).toBe("#0b0d12");
    expect(t.light.paper).toBe("#ffffff");
  });
});

// Every token used for text, on every surface it sits on. AA body text = 4.5:1.
const TEXT = ["ink", "ink-2", "muted", "faint", "blue", "green", "amber", "red"] as const;
const SURFACES = ["paper", "frame", "wash", "raised"] as const;
const AA = 4.5;

for (const theme of ["dark", "light"] as const) {
  describe(`AA contrast, ${theme} theme`, () => {
    const t = readThemeTokens(css)[theme];

    for (const fg of TEXT) {
      for (const bg of SURFACES) {
        it(`${fg} on ${bg}`, () => {
          expect(contrastRatio(t[fg], t[bg])).toBeGreaterThanOrEqual(AA);
        });
      }
    }

    it("on-blue on blue (primary button)", () => {
      expect(contrastRatio(t["on-blue"], t.blue)).toBeGreaterThanOrEqual(AA);
    });

    it("on-blue on the primary hover fill (blue 88% + ink)", () => {
      expect(contrastRatio(t["on-blue"], mix(t.blue, t.ink, 0.88))).toBeGreaterThanOrEqual(AA);
    });

    // Tinted fills: selected Chip (blue 14%), guest banner / auth banners (amber, red 10%).
    for (const bg of SURFACES) {
      it(`ink on selected-chip tint over ${bg}`, () => {
        expect(contrastRatio(t.ink, mix(t.blue, t[bg], 0.14))).toBeGreaterThanOrEqual(AA);
      });
      for (const accent of ["amber", "red"] as const) {
        it(`ink-2 and ${accent} on ${accent} 10% tint over ${bg}`, () => {
          const tint = mix(t[accent], t[bg], 0.1);
          expect(contrastRatio(t["ink-2"], tint)).toBeGreaterThanOrEqual(AA);
          expect(contrastRatio(t[accent], tint)).toBeGreaterThanOrEqual(AA);
        });
      }
    }
  });
}
