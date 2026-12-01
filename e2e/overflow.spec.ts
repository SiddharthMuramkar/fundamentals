import { expect, test } from "@playwright/test";

const WIDTHS = [375, 768, 1280, 1440, 1920];
const THEMES = ["dark", "light"] as const;

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    test(`no horizontal overflow on / at ${width}px (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("fof-theme", t), theme);
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }
}
