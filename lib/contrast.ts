/** WCAG 2.x contrast helpers, used by the AA audit of the theme tokens in app/globals.css. */

export type Hex = string;
export type ThemeTokens = Record<string, Hex>;

function channels(hex: Hex): [number, number, number] {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance(hex: Hex): number {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: Hex, b: Hex): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** `weight` of `a` composited over `b` (sRGB approximation of `color-mix(a weight%, b)`). */
export function mix(a: Hex, b: Hex, weight: number): Hex {
  const ca = channels(a);
  const cb = channels(b);
  return (
    "#" +
    ca
      .map((v, i) => Math.round(v * weight + cb[i] * (1 - weight)))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function block(css: string, selector: RegExp): ThemeTokens {
  const body = css.match(selector)?.[1];
  if (!body) throw new Error(`theme block not found: ${selector}`);
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2].toLowerCase()]));
}

/** Reads the dark (`:root, [data-theme="dark"]`) and light token blocks from globals.css. */
export function readThemeTokens(css: string): { dark: ThemeTokens; light: ThemeTokens } {
  return {
    dark: block(css, /\[data-theme="dark"\]\s*\{([^}]*)\}/),
    light: block(css, /\[data-theme="light"\]\s*\{([^}]*)\}/),
  };
}
