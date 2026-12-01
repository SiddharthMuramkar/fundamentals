import { expect, test, type Page } from "@playwright/test";

const hero = (page: Page) => page.getByRole("region", { name: "Lesson 7 product demo" });

async function setYield3pct(page: Page) {
  const slider = hero(page).getByRole("slider", { name: "Market yield" });
  await slider.focus();
  for (let i = 0; i < 20; i++) await slider.press("ArrowRight"); // 0.05% steps: 2.00% -> 3.00%
  await expect(slider).toHaveAttribute("aria-valuetext", "Market yield, 3.00 percent");
}

test.describe("hero product window", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("frames Lesson 7 with collapsed Step pills and a live bond-pricer at $1,089.83", async ({ page }) => {
    const h = hero(page);
    await expect(h.getByText("Lesson 7 · Valuing a Contractual Claim (Bonds)")).toBeVisible();
    const pills = h.getByRole("list", { name: "Lesson 7 Steps" }).getByRole("listitem");
    await expect(pills).toHaveCount(10);
    await expect(h.locator('[aria-current="step"]')).toHaveText(/interactive/i);
    await expect(h.getByTestId("readout-price")).toContainText("$1,089.83");
    await expect(h.getByRole("region", { name: "Tutor" })).toContainText(/convexity/i);
  });

  test("keyboard slider move changes the price and the Widget Snapshot shows the input diff only", async ({ page }) => {
    const h = hero(page);
    await setYield3pct(page);
    await expect(h.getByTestId("readout-price")).toContainText("$1,000.00");
    const snapshot = h.getByRole("group", { name: "Widget Snapshot" });
    await expect(snapshot).toContainText("yield: 2.00% → 3.00%");
    await expect(snapshot).not.toContainText("$");
  });

  test("Explain this adds a learner chip and a scripted reply with the current yield; actions lock while streaming", async ({ page }) => {
    const h = hero(page);
    await setYield3pct(page);
    const explain = h.getByRole("button", { name: "Explain this" });
    await explain.click();
    const tutor = h.getByRole("region", { name: "Tutor" });
    await expect(tutor.getByText("▸ Explain this: price vs yield")).toBeVisible();
    await expect(explain).toBeDisabled();
    await expect(h.getByRole("button", { name: "Continue →" })).toBeDisabled();
    await expect(h.getByRole("slider", { name: "Market yield" })).toBeEnabled();
    await expect(tutor.getByRole("article").last()).toContainText("You've set the yield to 3.00%");
    await expect(explain).toBeEnabled({ timeout: 10_000 });
  });

  test("Continue → also replies with the current inputs", async ({ page }) => {
    const h = hero(page);
    await h.getByRole("button", { name: "Continue →" }).click();
    const tutor = h.getByRole("region", { name: "Tutor" });
    await expect(tutor.getByText("▸ Continue")).toBeVisible();
    await expect(tutor.getByRole("article").last()).toContainText("at a 2.00% yield", { timeout: 10_000 });
  });

  test("the Detour answers inline and leaves the Step pill unchanged", async ({ page }) => {
    const h = hero(page);
    const current = h.locator('[aria-current="step"]');
    const before = await current.textContent();
    await h.getByRole("button", { name: "Wait — why does a lower coupon move more?" }).click();
    const detour = h.getByRole("article", { name: "Detour" });
    await expect(detour).toContainText("lower coupon", { timeout: 10_000 });
    await expect(current).toHaveText(before!);
  });

  test("a Citation opens the verbatim Slide 7.5 excerpt", async ({ page }) => {
    const h = hero(page);
    await h.getByRole("button", { name: "Slide 7.5" }).first().click();
    const card = page.getByRole("dialog", { name: "Slide 7.5: Bond Convexity" });
    await expect(card).toBeVisible();
    await expect(card).toContainText("This asymmetric response to interest rate changes is called convexity.");
    await expect(card).toContainText("Percentage change in price = +9.06%");
  });
});

for (const width of [375, 768, 1280, 1920]) {
  test(`hero window fits inside the viewport at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const box = (await hero(page).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    const widget = (await hero(page).locator('[data-widget="bond-pricer"]').boundingBox())!;
    expect(widget.x + widget.width).toBeLessThanOrEqual(box.x + box.width);
  });
}
