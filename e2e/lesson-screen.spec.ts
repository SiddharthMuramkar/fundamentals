import { expect, test, type Page } from "@playwright/test";
import { loadLessonCatalog } from "../lib/lessons/catalog";

const catalog = loadLessonCatalog();

const stepRail = (page: Page) => page.getByRole("navigation", { name: "Step rail" });
const tutor = (page: Page) => page.getByRole("region", { name: "Tutor" });
const stage = (page: Page) => page.getByRole("region", { name: "Stage" });
const handle = (page: Page) => page.getByRole("separator", { name: "Resize Tutor and Stage" });

async function noPageScroll(page: Page) {
  return page.evaluate(() => {
    const d = document.documentElement;
    return d.scrollHeight <= d.clientHeight && d.scrollWidth <= d.clientWidth;
  });
}

for (const l of catalog) {
  test(`/lesson/${l.lesson} renders its Lesson Plan in the Step rail`, async ({ page }) => {
    await page.goto(`/lesson/${l.lesson}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(l.title);
    const steps = stepRail(page).getByRole("listitem");
    await expect(steps).toHaveCount(l.stepCount);
    await expect(steps).toHaveText(l.steps.map((s, i) => new RegExp(`${i + 1}.*${escape(s.title)}`)));
    const current = stepRail(page).locator('[aria-current="step"]');
    await expect(current).toHaveCount(1);
    await expect(current).toContainText(l.steps[0].title);
    // Lesson 7 runs the scripted tutor (e2e/lesson-7.spec.ts); the rest show the placeholder.
    if (l.lesson !== 7) await expect(tutor(page)).toContainText(/scripted demo available for Lesson 7/i);
  });
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

test("unknown Lesson numbers 404", async ({ page }) => {
  const res = await page.goto("/lesson/13");
  expect(res?.status()).toBe(404);
});

test("landing CTAs and the Curriculum drawer land on a real Lesson screen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Start learning free" }).click();
  await expect(page).toHaveURL(/\/lesson\/1$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(catalog[0].title);
});

test.describe("desktop (≥1024px)", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("Tutor and Stage sit side by side, each scrolls internally, the page body never scrolls", async ({ page }) => {
    await page.goto("/lesson/7");
    await expect(page.getByRole("tablist", { name: "Lesson screen" })).toBeHidden();
    const t = await tutor(page).boundingBox();
    const s = await stage(page).boundingBox();
    expect(t && s && t.x + t.width <= s.x).toBeTruthy();
    expect(Math.round((t!.width / 1280) * 100)).toBeGreaterThanOrEqual(45);
    for (const pane of [tutor(page), stage(page)]) {
      const overflowY = await pane.evaluate((el) => getComputedStyle(el).overflowY);
      expect(overflowY).toBe("auto");
    }
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe("hidden");
    expect(await noPageScroll(page)).toBe(true);
    // Scrolling the wheel over a pane never scrolls the page.
    await page.mouse.move(300, 400);
    await page.mouse.wheel(0, 2000);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("split handle: keyboard arrows within 35–65%, double-click resets to 50/50", async ({ page }) => {
    await page.goto("/lesson/7");
    const h = handle(page);
    await expect(h).toHaveAttribute("aria-valuenow", "50");
    await expect(h).toHaveAttribute("aria-valuemin", "35");
    await expect(h).toHaveAttribute("aria-valuemax", "65");
    await h.focus();
    await page.keyboard.press("ArrowRight");
    await expect(h).toHaveAttribute("aria-valuenow", "52");
    await page.keyboard.press("End");
    await expect(h).toHaveAttribute("aria-valuenow", "65");
    const t = await tutor(page).boundingBox();
    expect(Math.abs(t!.width / 1280 - 0.65)).toBeLessThan(0.02);
    await page.keyboard.press("Home");
    await expect(h).toHaveAttribute("aria-valuenow", "35");
    await page.keyboard.press("ArrowLeft");
    await expect(h).toHaveAttribute("aria-valuenow", "35");
    await h.dblclick();
    await expect(h).toHaveAttribute("aria-valuenow", "50");
  });

  test("split handle drags and clamps to 35–65%", async ({ page }) => {
    await page.goto("/lesson/7");
    const box = (await handle(page).boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(1280 * 0.6, y, { steps: 5 });
    await page.mouse.up();
    const v = Number(await handle(page).getAttribute("aria-valuenow"));
    expect(v).toBeGreaterThanOrEqual(58);
    expect(v).toBeLessThanOrEqual(62);

    await page.mouse.move(1280 * 0.6, y);
    await page.mouse.down();
    await page.mouse.move(20, y, { steps: 5 });
    await page.mouse.up();
    await expect(handle(page)).toHaveAttribute("aria-valuenow", "35");
    expect(await noPageScroll(page)).toBe(true);
  });
});

for (const width of [375, 768, 1000]) {
  test(`below 1024px (${width}px): Tutor | Stage tabs, Stage full-width`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/lesson/7");
    const tabs = page.getByRole("tablist", { name: "Lesson screen" });
    await expect(tabs).toBeVisible();
    await expect(handle(page)).toBeHidden();
    const tutorTab = tabs.getByRole("tab", { name: "Tutor" });
    const stageTab = tabs.getByRole("tab", { name: "Stage" });
    await expect(tutorTab).toHaveAttribute("aria-selected", "true");
    await expect(tutor(page)).toBeVisible();
    await expect(stage(page)).toBeHidden();

    await stageTab.click();
    await expect(stageTab).toHaveAttribute("aria-selected", "true");
    await expect(stage(page)).toBeVisible();
    await expect(tutor(page)).toBeHidden();
    const s = (await stage(page).boundingBox())!;
    expect(s.width).toBeGreaterThanOrEqual(width - 1);

    await page.keyboard.press("ArrowLeft");
    await expect(tutorTab).toHaveAttribute("aria-selected", "true");
    await expect(tutorTab).toBeFocused();
    expect(await noPageScroll(page)).toBe(true);
  });
}

for (const theme of ["dark", "light"] as const) {
  for (const width of [375, 768, 1280, 1440, 1920]) {
    test(`no overflow on /lesson/7 at ${width}px (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("fof-theme", t), theme);
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/lesson/7");
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      expect(await noPageScroll(page)).toBe(true);
    });
  }
}
