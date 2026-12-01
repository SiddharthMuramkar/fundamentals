import { expect, test, type Page } from "@playwright/test";

async function openBalanceSheet(page: Page) {
  await page.goto("/");
  const section = page.locator("#widgets");
  await section.getByRole("tab", { name: "Balance sheet" }).click();
  const widget = section.locator('[data-widget="balance-sheet"]');
  await expect(widget).toBeVisible();
  return { section, widget };
}

/** Samples the growth box height every frame for ~500ms after clicking `button`. */
async function sampleHeights(page: Page, buttonName: string) {
  return page.evaluate(async (name) => {
    const root = document.querySelector('[data-widget="balance-sheet"]')!;
    const btn = [...root.querySelectorAll("button")].find((b) => b.textContent?.trim() === name)!;
    const box = root.querySelector('[data-explain-target="box:aip"]') as HTMLElement;
    const heights: number[] = [];
    btn.click();
    const start = performance.now();
    await new Promise<void>((resolve) => {
      const tick = () => {
        heights.push(Math.round(box.getBoundingClientRect().height * 10) / 10);
        if (performance.now() - start < 500) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
    return heights;
  }, buttonName);
}

test.describe("balance-sheet Widget", () => {
  test("renders the four boxes with computed defaults and the simplification label", async ({ page }) => {
    const { widget } = await openBalanceSheet(page);
    for (const id of ["box:aip", "box:growth", "box:debt", "box:equity"]) {
      await expect(widget.locator(`[data-explain-target="${id}"]`)).toBeVisible();
    }
    await expect(widget.getByTestId("readout-assets-in-place")).toContainText("$1,250M");
    await expect(widget.getByTestId("readout-growth-assets")).toContainText("$250M");
    await expect(widget.getByTestId("readout-debt")).toContainText("$500M");
    await expect(widget.getByTestId("readout-equity")).toContainText("$1,000M");
    await expect(widget.getByTestId("simplification-note")).toContainText(/simplified/i);
  });

  test("growth assets turn negative (crimson, signed) when ROIC < cost of capital", async ({ page }) => {
    const { widget } = await openBalanceSheet(page);
    const growth = widget.locator('[data-explain-target="box:growth"]');
    await expect(growth).toHaveAttribute("data-negative", "false");
    const roic = widget.getByRole("slider", { name: "Return on new investment" });
    await expect(roic).toHaveAttribute("aria-valuetext", "Return on new investment, 12.00 percent");
    await roic.fill("5");
    await expect(growth).toHaveAttribute("data-negative", "true");
    await expect(widget.getByTestId("readout-growth-assets")).toContainText("−$187.5M");
    await expect(widget.getByTestId("readout-growth-assets")).toContainText(/destroys value/i);
  });

  test("life-cycle presets, Damodaran's example and Reset", async ({ page }) => {
    const { widget } = await openBalanceSheet(page);
    await widget.getByRole("button", { name: "Garage Start-up" }).click();
    await expect(widget.getByTestId("readout-assets-in-place")).toContainText("$0M");
    await expect(widget.getByRole("button", { name: "Garage Start-up" })).toHaveAttribute("aria-pressed", "true");
    await expect(widget.getByText("Illustrative numbers")).toBeVisible();

    await widget.getByRole("button", { name: "Load Damodaran's Example" }).click();
    await expect(widget.locator('[data-explain-target="box:growth"]')).toHaveAttribute("data-negative", "true");

    await widget.getByRole("button", { name: "Reset" }).click();
    await expect(widget.getByTestId("readout-assets-in-place")).toContainText("$1,250M");
  });

  test("presets animate the boxes", async ({ page }) => {
    await openBalanceSheet(page);
    const heights = await sampleHeights(page, "Mature Utility");
    expect(new Set(heights).size).toBeGreaterThan(3);
  });

  test("presets snap instantly under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openBalanceSheet(page);
    const heights = await sampleHeights(page, "Mature Utility");
    expect(new Set(heights.slice(1)).size).toBe(1);
  });

  for (const width of [320, 375, 768, 1440]) {
    test(`no overflow at ${width}px in both Playground widths`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const { section, widget } = await openBalanceSheet(page);
      for (const mode of ["Stage View", "Compact Split"]) {
        await section.getByRole("radio", { name: mode }).click();
        for (const preset of ["Garage Start-up", "Declining Retailer"]) {
          await widget.getByRole("button", { name: preset }).click();
          const { sw, cw } = await widget.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
          expect(sw).toBeLessThanOrEqual(cw);
          const doc = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect(doc).toBeLessThanOrEqual(0);
        }
      }
    });
  }
});
