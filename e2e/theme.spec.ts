import { expect, test } from "@playwright/test";

/** Captures data-theme as soon as <html> exists, before any paint-time JS of ours runs later. */
async function firstPaintTheme(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    const obs = new MutationObserver(() => {
      const t = document.documentElement?.getAttribute("data-theme");
      // Record the value present when <body> first appears (i.e. before first paint).
      if (document.body && !(window as any).__firstPaintTheme) {
        (window as any).__firstPaintTheme = t ?? "none";
        obs.disconnect();
      }
    });
    obs.observe(document, { childList: true, subtree: true });
  });
}

test.describe("theme", () => {
  // Browsers no longer expose "no-preference" (Chromium reports light), so the
  // dark default is exercised in the unit test; here: OS dark, nothing stored.
  test("is dark on first visit when nothing is stored and the OS is dark", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await firstPaintTheme(page);
    await page.goto("/");
    expect(await page.evaluate(() => (window as any).__firstPaintTheme)).toBe("dark");
  });

  test("respects OS light preference on first visit", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await firstPaintTheme(page);
    await page.goto("/");
    expect(await page.evaluate(() => (window as any).__firstPaintTheme)).toBe("light");
  });

  test("toggle persists across reload with data-theme set on first paint", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await firstPaintTheme(page);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.reload();
    expect(await page.evaluate(() => (window as any).__firstPaintTheme)).toBe("light");
    await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();
  });
});

test("reduced motion makes transitions instant", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const longest = await page.evaluate(() => {
    let max = 0;
    for (const el of Array.from(document.querySelectorAll("*"))) {
      const cs = getComputedStyle(el);
      for (const d of [...cs.transitionDuration.split(","), ...cs.animationDuration.split(",")]) {
        max = Math.max(max, parseFloat(d) || 0);
      }
    }
    return max;
  });
  expect(longest).toBe(0);
});

test("transitions exist without reduced motion (toggle icon animates)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const icon = page.getByRole("button", { name: /Switch to/ }).locator("svg").first();
  const dur = await icon.evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
  expect(dur).toBeGreaterThan(0);
});
