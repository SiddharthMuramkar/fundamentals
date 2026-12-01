import { expect, test, type Page } from "@playwright/test";

async function openTimeline(page: Page) {
  await page.goto("/");
  const section = page.locator("#widgets");
  await section.getByRole("tab", { name: "Time value" }).click();
  const widget = section.locator('[data-widget="cash-flow-timeline"]');
  await expect(widget).toBeVisible();
  return { section, widget };
}

test.describe("cash-flow-timeline Widget", () => {
  test("defaults to the Slide 6.4 timeline with FV and PV on every bar", async ({ page }) => {
    const { widget } = await openTimeline(page);
    const bars = widget.locator('[data-explain-target^="bar:t"]');
    await expect(bars).toHaveCount(4);
    await expect(widget.locator('[data-explain-target="bar:t1"]')).toContainText("$100");
    await expect(widget.locator('[data-explain-target="bar:t1"]')).toContainText("$90.91");
    await expect(widget.locator('[data-explain-target="bar:t4"]')).toContainText("$68.30");
    await expect(widget.getByTestId("readout-total")).toContainText("$316.99");
    await expect(widget.getByTestId("readout-ear")).toContainText("10.00%");
  });

  test("the PV breakdown lists each flow and a total that adds up", async ({ page }) => {
    const { widget } = await openTimeline(page);
    const table = widget.getByRole("table", { name: /PV breakdown/ });
    await expect(table.getByRole("row")).toHaveCount(1 + 4 + 1);
    await expect(table.getByRole("row").last()).toContainText("$316.99");
  });

  test("compounding frequency changes the effective rate and the PVs", async ({ page }) => {
    const { widget } = await openTimeline(page);
    await widget.getByRole("radio", { name: "Semi-annual" }).click();
    await expect(widget.getByTestId("readout-ear")).toContainText("10.25%");
    await widget.getByRole("radio", { name: "Continuous" }).click();
    await expect(widget.getByTestId("readout-ear")).toContainText("10.52%");
    await expect(widget.locator('[data-explain-target="bar:t1"]')).toContainText("$90.48");
  });

  test("Load Damodaran's Example shows the Slide 6.10 annuity, Reset restores defaults", async ({ page }) => {
    const { widget } = await openTimeline(page);
    await widget.getByRole("button", { name: "Load Damodaran's Example" }).click();
    await expect(widget.getByTestId("readout-total")).toContainText("$3,790.79");
    await expect(widget.getByTestId("readout-shortcut")).toContainText("$3,790.79");
    await expect(widget.locator('[data-explain-target^="bar:t"]')).toHaveCount(5);
    await widget.getByRole("button", { name: "Reset" }).click();
    await expect(widget.getByTestId("readout-total")).toContainText("$316.99");
  });

  test("discount rate slider works by keyboard with spoken value text", async ({ page }) => {
    const { widget } = await openTimeline(page);
    const slider = widget.getByRole("slider", { name: "Discount rate" });
    await expect(slider).toHaveAttribute("aria-valuetext", "Discount rate, 10.00 percent");
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuetext", "Discount rate, 10.25 percent");
    await expect(widget.getByTestId("readout-total")).not.toContainText("$316.99");
  });

  test("visitor can edit a part and add a simple cash flow", async ({ page }) => {
    const { widget } = await openTimeline(page);
    await widget.getByLabel("Part 1 amount").fill("200");
    await expect(widget.getByTestId("readout-total")).toContainText("$633.97");
    await widget.getByRole("button", { name: "Add cash flow" }).click();
    await widget.getByLabel("Part 2 year").fill("6");
    await expect(widget.locator('[data-explain-target^="bar:t"]')).toHaveCount(6);
  });

  test("tab keeps its values when switching away and back", async ({ page }) => {
    const { section, widget } = await openTimeline(page);
    await widget.getByRole("radio", { name: "Monthly" }).click();
    await section.getByRole("tab").first().click();
    await section.getByRole("tab", { name: "Time value" }).click();
    await expect(section.locator('[data-widget="cash-flow-timeline"]').getByRole("radio", { name: "Monthly" })).toBeChecked();
  });
});

for (const width of [320, 375, 768, 1280, 1920]) {
  test(`cash-flow-timeline has no overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const { section, widget } = await openTimeline(page);
    await widget.getByRole("button", { name: "Load Damodaran's Example" }).click();
    for (const mode of ["Stage View", "Compact Split"]) {
      await section.getByRole("radio", { name: mode }).click();
      for (const preset of [0, 1]) {
        if (preset) {
          // Widest stream: 30 yearly bars.
          await widget.getByLabel("Part 1 years").fill("30");
        }
        const { sw, cw } = await widget.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
        expect(sw).toBeLessThanOrEqual(cw);
        const doc = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(doc).toBeLessThanOrEqual(0);
      }
    }
  });
}
