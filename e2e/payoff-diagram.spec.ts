import { expect, test, type Page } from "@playwright/test";

async function openPayoff(page: Page) {
  await page.goto("/");
  const section = page.locator("#widgets");
  await section.getByRole("tab", { name: "Payoff diagram" }).click();
  const widget = section.locator('[data-widget="payoff-diagram"]');
  await expect(widget).toBeVisible();
  return { section, widget };
}

test.describe("payoff-diagram Widget", () => {
  test("defaults: long call at the strike loses the premium; unbounded gain reads Unlimited", async ({ page }) => {
    const { widget } = await openPayoff(page);
    await expect(widget.getByTestId("readout-pnl")).toContainText("−$10.00");
    await expect(widget.getByTestId("readout-pnl")).toContainText("Loss");
    await expect(widget.getByTestId("readout-breakeven")).toContainText("$110.00");
    await expect(widget.getByTestId("readout-max-gain")).toContainText("Unlimited");
    await expect(widget.getByTestId("readout-max-loss")).toContainText("$10.00");
  });

  test("Seller flips the bounds: unlimited loss on a short call", async ({ page }) => {
    const { widget } = await openPayoff(page);
    await widget.getByRole("radio", { name: "Seller" }).click();
    await expect(widget.getByTestId("readout-max-loss")).toContainText("Unlimited");
    await expect(widget.getByTestId("readout-max-gain")).toContainText("$10.00");
    await expect(widget.getByTestId("readout-pnl")).toContainText("+$10.00");
    await expect(widget.getByTestId("readout-pnl")).toContainText("Gain");
    await widget.getByRole("radio", { name: "Put" }).click();
    await expect(widget.getByTestId("readout-max-loss")).toContainText("$90.00");
    await expect(widget.getByTestId("readout-breakeven")).toContainText("$90.00");
  });

  test("Load Damodaran's Example loads the Slide 9.3 long call; Reset restores defaults", async ({ page }) => {
    const { widget } = await openPayoff(page);
    await widget.getByRole("button", { name: "Load Damodaran's Example" }).click();
    await expect(widget.getByTestId("readout-pnl")).toContainText("+$15.00");
    await expect(widget.getByTestId("readout-breakeven")).toContainText("$55.00");
    await expect(widget.getByTestId("readout-max-loss")).toContainText("$5.00");
    await widget.getByRole("button", { name: "Reset" }).click();
    await expect(widget.getByTestId("readout-pnl")).toContainText("−$10.00");
  });

  test("S_T moves by keyboard slider", async ({ page }) => {
    const { widget } = await openPayoff(page);
    const slider = widget.getByRole("slider", { name: "Price at expiry (S_T)" });
    await expect(slider).toHaveAttribute("aria-valuetext", "Price at expiry (S_T), 100 dollars");
    await slider.focus();
    for (let i = 0; i < 30; i++) await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveAttribute("aria-valuetext", "Price at expiry (S_T), 130 dollars");
    await expect(widget.getByTestId("readout-pnl")).toContainText("+$20.00");
  });

  test("S_T moves by dragging the chart handle, mirrored in the slider", async ({ page }) => {
    const { widget } = await openPayoff(page);
    const handle = widget.getByTestId("st-handle");
    // Let the chart finish its tween to the measured width before grabbing the handle.
    let prev = -1;
    await expect
      .poll(async () => {
        const x = (await handle.boundingBox())!.x;
        const settled = Math.abs(x - prev) < 0.5;
        prev = x;
        return settled;
      })
      .toBe(true);
    const box = (await handle.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 120, y, { steps: 8 });
    await page.mouse.up();
    const slider = widget.getByRole("slider", { name: "Price at expiry (S_T)" });
    await expect(slider).not.toHaveAttribute("aria-valuetext", "Price at expiry (S_T), 100 dollars");
    const v = Number(await slider.inputValue());
    expect(v).toBeGreaterThan(100);
    await expect(widget.getByTestId("readout-pnl")).toContainText("Gain");
  });
});

for (const width of [320, 375, 768, 1280]) {
  for (const theme of ["dark", "light"] as const) {
    test(`payoff-diagram has no overflow at ${width}px (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("fof-theme", t), theme);
      await page.setViewportSize({ width, height: 900 });
      const { section, widget } = await openPayoff(page);
      for (const mode of ["Stage View", "Compact Split"]) {
        await section.getByRole("radio", { name: mode }).click();
        const { sw, cw } = await widget.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
        expect(sw).toBeLessThanOrEqual(cw);
        const doc = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(doc).toBeLessThanOrEqual(0);
      }
    });
  }
}
