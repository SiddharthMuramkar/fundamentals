import { expect, test, type Page } from "@playwright/test";
import { getLesson } from "../lib/lessons/catalog";

const lesson = getLesson(7)!;

const tutor = (page: Page) => page.getByRole("region", { name: "Tutor" });
const stage = (page: Page) => page.getByRole("region", { name: "Stage" });
const currentStep = (page: Page) => page.getByRole("navigation", { name: "Step rail" }).locator('[aria-current="step"]');
const continueButton = (page: Page) => tutor(page).getByRole("button", { name: "Continue", exact: true });
const lastTurn = (page: Page) => tutor(page).getByRole("article").last();

/** Waits until no Turn is streaming (Continue is disabled while one does). */
async function settled(page: Page) {
  await expect(continueButton(page)).toBeEnabled({ timeout: 15_000 });
}

async function next(page: Page) {
  await settled(page);
  await continueButton(page).click();
  await settled(page);
}

test.describe("Lesson 7 scripted flow (desktop)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("opens on Step 1 with the scripted enter Turn and an empty Stage", async ({ page }) => {
    await page.goto("/lesson/7");
    await expect(lastTurn(page)).toContainText("$30 a year for 10 years", { timeout: 15_000 });
    await expect(currentStep(page)).toContainText(lesson.steps[0].title);
    await expect(stage(page)).toContainText(/Stage is empty/);
  });

  test("Continue advances exactly one Step each time and drives the Stage", async ({ page }) => {
    await page.goto("/lesson/7");
    await next(page);
    await expect(currentStep(page)).toContainText(lesson.steps[1].title);
    await expect(page.getByText("Step 2 of 12")).toBeVisible();
    await expect(stage(page).locator('[data-widget="bond-pricer"]')).toHaveCount(0);

    await next(page);
    await expect(currentStep(page)).toContainText(lesson.steps[2].title);
    await expect(tutor(page).getByText("▸ Continue")).toHaveCount(2);
    await expect(stage(page).getByTestId("readout-price")).toContainText("$1,089.83");

    await next(page); // s07-ytm: the tutor patches the yield to 2.5%
    await expect(currentStep(page)).toContainText(lesson.steps[3].title);
    await expect(stage(page).getByTestId("readout-price")).toContainText("$1,043.76");

    await next(page);
    await next(page);
    await next(page); // s07-quiz-pricing
    await expect(currentStep(page)).toContainText(lesson.steps[6].title);
    await expect(stage(page).locator('[data-widget="quiz"]')).toBeVisible();
    await expect(page.getByText("Step 7 of 12")).toBeVisible();
  });

  test("a Detour answers without changing the Step", async ({ page }) => {
    await page.goto("/lesson/7");
    await settled(page);
    await tutor(page).getByRole("button", { name: "Does it matter who makes the promise?" }).click();
    await expect(tutor(page).getByRole("article", { name: "Detour" })).toContainText("It matters a lot", { timeout: 15_000 });
    await expect(currentStep(page)).toContainText(lesson.steps[0].title);
  });

  test("Widget Action chips appear learner-side; actions disable while streaming, inputs stay live", async ({ page }) => {
    await page.goto("/lesson/7");
    await next(page);
    await next(page);
    const explain = stage(page).getByRole("button", { name: "Explain this" });
    await explain.click();
    await expect(tutor(page).getByText("▸ Explain this: price vs yield")).toBeVisible();
    await expect(explain).toBeDisabled();
    await expect(stage(page).getByRole("button", { name: "Continue →" })).toBeDisabled();
    await expect(stage(page).getByRole("slider", { name: "Market yield" })).toBeEnabled();
    await expect(explain).toBeEnabled({ timeout: 15_000 });
    await expect(lastTurn(page)).toContainText("$1,089.83");
  });

  test("a Citation opens the Slide drawer over the Tutor pane; Escape restores focus", async ({ page }) => {
    await page.goto("/lesson/7");
    await settled(page);
    const pill = tutor(page).getByRole("button", { name: "Slide 7.1" }).first();
    await pill.click();
    const drawer = page.getByRole("dialog", { name: /Slide 7\.1/ });
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText("The nature of contractual claims");
    const box = await drawer.boundingBox();
    const tutorBox = await tutor(page).boundingBox();
    expect(box!.x).toBeLessThan(tutorBox!.x + 8);
    expect(box!.x + box!.width).toBeLessThanOrEqual(tutorBox!.x + tutorBox!.width + 16);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    expect(await drawer.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(pill).toBeFocused();
  });
});

test.describe("Lesson 7 scripted flow (phone)", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("the Stage tab gets a badge when the tutor changes the Stage, cleared when viewed", async ({ page }) => {
    await page.goto("/lesson/7");
    const stageTab = page.getByRole("tab", { name: /Stage/ });
    const badge = stageTab.getByRole("status", { name: "Stage changed" });
    await next(page);
    await expect(badge).toHaveCount(0);
    await next(page); // s07-risk-free-bond shows the bond-pricer
    await expect(badge).toBeVisible();
    await stageTab.click();
    await expect(badge).toHaveCount(0);
    await expect(stage(page).getByTestId("readout-price")).toContainText("$1,089.83");
  });

  test("Citations open as a bottom sheet that traps and restores focus", async ({ page }) => {
    await page.goto("/lesson/7");
    await settled(page);
    const pill = tutor(page).getByRole("button", { name: "Slide 7.1" }).first();
    await pill.click();
    const sheet = page.getByRole("dialog", { name: /Slide 7\.1/ });
    await expect(sheet).toBeVisible();
    const box = (await sheet.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(370);
    expect(box.y + box.height).toBeGreaterThanOrEqual(810);
    await sheet.getByRole("button", { name: "Close" }).click();
    await expect(sheet).toBeHidden();
    await expect(pill).toBeFocused();
  });
});
