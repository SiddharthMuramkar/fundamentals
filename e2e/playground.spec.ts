import { expect, test, type Page } from "@playwright/test";

const playground = (page: Page) => page.locator("#widgets");

test.describe("Widget Playground", () => {
  test("two-tone header, tab rail and width toggle render", async ({ page }) => {
    await page.goto("/");
    const section = playground(page);
    await expect(section.getByRole("heading", { level: 2 })).toHaveText(/Not slides\.\s*Live financial instruments\./);
    await expect(section.getByRole("tablist", { name: "Widgets" })).toBeVisible();
    await expect(section.getByRole("tab", { name: "Bond pricer" })).toHaveAttribute("aria-selected", "true");
    await expect(section.getByRole("radiogroup", { name: "Playground width" })).toBeVisible();
  });

  test("tab rail moves with arrow keys, Home and End, and wraps", async ({ page }) => {
    await page.goto("/");
    const tabs = playground(page).getByRole("tab");
    const count = await tabs.count();
    await tabs.first().focus();
    for (let i = 1; i <= count; i++) {
      await page.keyboard.press("ArrowRight");
      const expected = tabs.nth(i % count);
      await expect(expected).toBeFocused();
      await expect(expected).toHaveAttribute("aria-selected", "true");
    }
    await page.keyboard.press("End");
    await expect(tabs.nth(count - 1)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(tabs.first()).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(tabs.nth(count - 1)).toHaveAttribute("aria-selected", "true");
  });

  test("each of the 5 tabs renders an interactive Widget whose Damodaran example changes what it shows", async ({ page }) => {
    await page.goto("/");
    const section = playground(page);
    const tabs = section.getByRole("tab");
    await expect(tabs).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      await tabs.nth(i).click();
      const widget = section.locator("[data-widget]");
      await expect(widget).toHaveCount(1);
      await expect(widget.locator("input:enabled, select:enabled").first()).toBeVisible();
      const state = () =>
        widget.evaluate(
          (el) =>
            (el as HTMLElement).innerText +
            [...el.querySelectorAll("input, select")]
              .map((i) => ((i as HTMLInputElement).type === "radio" ? String((i as HTMLInputElement).checked) : (i as HTMLInputElement).value))
              .join("|"),
        );
      const before = await state();
      await widget.getByRole("button", { name: "Load Damodaran's Example" }).click();
      await expect.poll(state).not.toBe(before);
    }
  });

  test("bond-pricer defaults to the Slide 7.3 Treasury price", async ({ page }) => {
    await page.goto("/");
    const widget = playground(page).locator('[data-widget="bond-pricer"]');
    await expect(widget.getByTestId("readout-price")).toContainText("$1,089.83");
    await expect(widget.getByTestId("readout-ytm")).toContainText("2.00%");
  });

  test("Load Damodaran's Example shows the Slide 7.10 BBB numbers with the 2015 spread", async ({ page }) => {
    await page.goto("/");
    const widget = playground(page).locator('[data-widget="bond-pricer"]');
    await widget.getByRole("button", { name: "Load Damodaran's Example" }).click();
    await expect(widget.getByTestId("readout-price")).toContainText("$899.86");
    await expect(widget.getByTestId("readout-ytm")).toContainText("4.25%");
    await expect(widget.getByLabel(/Credit rating \(2015 spreads\)/)).toHaveValue("BBB");
    await expect(widget.getByRole("button", { name: "±1% Rate Shock" })).toHaveAttribute("aria-pressed", "true");

    await widget.getByRole("button", { name: "Reset" }).click();
    await expect(widget.getByTestId("readout-price")).toContainText("$1,089.83");
  });

  test("market yield slider works by keyboard with spoken value text", async ({ page }) => {
    await page.goto("/");
    const widget = playground(page).locator('[data-widget="bond-pricer"]');
    const slider = widget.getByRole("slider", { name: "Market yield" });
    await expect(slider).toHaveAttribute("aria-valuetext", "Market yield, 2.00 percent");
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuetext", "Market yield, 2.05 percent");
    await page.keyboard.press("PageUp");
    await expect(slider).not.toHaveAttribute("aria-valuetext", "Market yield, 2.05 percent");
    await expect(widget.getByTestId("readout-price")).not.toContainText("$1,089.83");
  });

  test("key outputs are announced in a polite live region", async ({ page }) => {
    await page.goto("/");
    const widget = playground(page).locator('[data-widget="bond-pricer"]');
    const live = widget.locator('[aria-live="polite"]');
    await widget.getByRole("radio", { name: "30y" }).click();
    await expect(live).toContainText(/Price \$[\d,]+\.\d\d/);
    await expect(live).toContainText("30-year");
  });

  test("Stage View / Compact Split changes the Widget width", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const section = playground(page);
    const widget = section.locator('[data-widget="bond-pricer"]');
    const stage = (await widget.boundingBox())!.width;
    await section.getByRole("radio", { name: "Compact Split" }).click();
    await expect.poll(async () => (await widget.boundingBox())!.width).toBeLessThan(stage - 200);
    await section.getByRole("radio", { name: "Stage View" }).click();
    await expect.poll(async () => (await widget.boundingBox())!.width).toBeCloseTo(stage, 0);
  });
});

const WIDTHS = [375, 768, 1280, 1440, 1920];
for (const theme of ["dark", "light"] as const) {
  for (const width of WIDTHS) {
    test(`no overflow on the Widget root at ${width}px (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("fof-theme", t), theme);
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const section = playground(page);
      for (const mode of ["Stage View", "Compact Split"]) {
        await section.getByRole("radio", { name: mode }).click();
        const roots = section.locator("[data-widget]");
        await expect(roots.first()).toBeVisible();
        const overflow = await roots.evaluateAll((els) =>
          els.map((el) => ({ sw: el.scrollWidth, cw: el.clientWidth })),
        );
        for (const { sw, cw } of overflow) expect(sw).toBeLessThanOrEqual(cw);
        const doc = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(doc).toBeLessThanOrEqual(0);
      }
    });
  }
}
