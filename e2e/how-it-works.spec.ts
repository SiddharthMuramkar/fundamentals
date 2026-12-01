import { expect, test, type Page } from "@playwright/test";

const section = (page: Page) => page.getByRole("region", { name: "How it works" });

test.describe("How it works strip", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/#how-it-works");
  });

  test("has the two-tone header", async ({ page }) => {
    await expect(section(page).getByRole("heading", { level: 2 })).toHaveText(
      /A fixed Lesson Plan\.\s*A live Stage beside you\./,
    );
  });

  test("mini Step rail advances by click and by keyboard", async ({ page }) => {
    const rail = section(page).getByRole("list", { name: "Mini Step rail" });
    const steps = rail.getByRole("button");
    await expect(steps).toHaveText([/hook/i, /concept/i, /interactive/i, /quiz/i, /recap/i]);
    await expect(rail.locator('[aria-current="step"]')).toHaveText(/hook/i);

    await rail.getByRole("button", { name: /quiz/i }).click();
    await expect(rail.locator('[aria-current="step"]')).toHaveText(/quiz/i);

    await rail.getByRole("button", { name: /concept/i }).focus();
    await page.keyboard.press("Enter");
    await expect(rail.locator('[aria-current="step"]')).toHaveText(/concept/i);
    await expect(section(page).getByTestId("mini-step-caption")).toContainText(/concept/i);
  });

  test("mini Stage applies show_widget, patch_widget and clear_stage with at most one live Widget", async ({ page }) => {
    const s = section(page);
    const stage = s.getByRole("region", { name: "Mini Stage" });
    const show = s.getByRole("button", { name: "show_widget" });
    const patch = s.getByRole("button", { name: "patch_widget" });
    const clear = s.getByRole("button", { name: "clear_stage" });

    await expect(stage).toContainText("Stage is empty");
    await expect(patch).toBeDisabled();
    await expect(clear).toBeDisabled();

    await show.click();
    await expect(stage.locator("[data-micro-widget]")).toHaveCount(1);
    await expect(stage).toContainText("$1,089.83"); // 3% coupon, 10y, 2% yield (Slide 7.3)
    await expect(s.getByTestId("mini-stage-op")).toContainText('show_widget {widget: "bond-pricer"');

    await patch.focus();
    await page.keyboard.press("Enter");
    await expect(stage).toContainText("3.00%");
    await expect(stage).toContainText("$1,000.00");
    await expect(s.getByTestId("mini-stage-op")).toContainText("patch_widget {inputs: {rf: 0.03}}");

    await show.click(); // replaces the live Widget, never adds a second
    await expect(stage.locator("[data-micro-widget]")).toHaveCount(1);
    await expect(stage).toContainText("$1,089.83");

    await clear.click();
    await expect(stage).toContainText("Stage is empty");
    await expect(stage.locator("[data-micro-widget]")).toHaveCount(0);
  });

  test("mini Detour chip shows an answer while the Step badge stays pinned", async ({ page }) => {
    const demo = section(page).getByRole("group", { name: "Detour demo" });
    const badge = demo.getByTestId("detour-step-badge");
    await expect(badge).toHaveText("Step 3 of 5 · interactive");
    await expect(demo.getByRole("article", { name: "Detour" })).toHaveCount(0);

    const chip = demo.getByRole("button", { name: "Why does price fall when yields rise?" });
    await chip.focus();
    await page.keyboard.press("Enter");
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expect(demo.getByRole("article", { name: "Detour" })).toContainText(/yield/i);
    await expect(badge).toHaveText("Step 3 of 5 · interactive");

    await chip.click();
    await expect(demo.getByRole("article", { name: "Detour" })).toHaveCount(0);
  });

  for (const how of ["hover", "focus", "click"] as const) {
    test(`Slide 7.5 Citation previews the source card on ${how}`, async ({ page }) => {
      const pill = section(page).getByRole("button", { name: "Slide 7.5" });
      const card = page.getByRole("dialog", { name: "Slide 7.5: Bond Convexity" });
      await expect(card).toBeHidden();
      if (how === "hover") await pill.hover();
      if (how === "focus") await pill.focus();
      if (how === "click") await pill.click();
      await expect(card).toBeVisible();
      await expect(card).toContainText("This asymmetric response to interest rate changes is called convexity.");
    });
  }
});

/** Distinct row tops / column lefts of the four demo cards. */
async function cardGrid(page: Page) {
  const cards = section(page).getByRole("list", { name: "How it works demos" }).locator(":scope > li");
  await expect(cards).toHaveCount(4);
  const boxes = await Promise.all((await cards.all()).map(async (c) => (await c.boundingBox())!));
  const distinct = (xs: number[]) => new Set(xs.map((x) => Math.round(x))).size;
  return { rows: distinct(boxes.map((b) => b.y)), cols: distinct(boxes.map((b) => b.x)) };
}

for (const [width, rows, cols] of [
  [1280, 1, 4],
  [1920, 1, 4],
  [768, 2, 2],
  [1000, 2, 2],
  [375, 4, 1],
  [320, 4, 1],
] as const) {
  test(`How it works reflows to ${rows}×${cols} at ${width}px with no overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#how-it-works");
    expect(await cardGrid(page)).toEqual({ rows, cols });
    const overflow = await section(page).evaluate((el) =>
      [el, ...el.querySelectorAll("*")].some((n) => n.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5),
    );
    expect(overflow).toBe(false);
  });
}

test("phone stack separates the demos with horizontal rules", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto("/#how-it-works");
  const cards = section(page).getByRole("list", { name: "How it works demos" }).locator(":scope > li");
  for (const i of [1, 2, 3]) {
    const border = await cards.nth(i).evaluate((el) => getComputedStyle(el).borderTopWidth);
    expect(border).not.toBe("0px");
  }
});
