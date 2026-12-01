import { expect, test, type Page } from "@playwright/test";
import { loadLessonCatalog } from "../lib/lessons/catalog";

const catalog = loadLessonCatalog();

function board(page: Page) {
  return page.getByRole("region", { name: "Curriculum Board" });
}

function cards(page: Page) {
  return board(page).getByRole("article");
}

test.beforeEach(async ({ page }) => {
  await page.goto("/#curriculum");
});

test("header, filters with counts, and tally", async ({ page }) => {
  const b = board(page);
  await expect(b.getByRole("heading", { level: 2 })).toHaveText(/Twelve Lessons\.\s*Every core idea in finance\./);
  await expect(b.getByText("12 of 12 Lessons")).toBeVisible();
  await expect(cards(page)).toHaveCount(12);

  const filters: [string, string[]][] = [
    ["Business & Cash Flows (3)", ["NO. 01", "NO. 02", "NO. 03"]],
    ["Risk & Time Value (3)", ["NO. 04", "NO. 05", "NO. 06"]],
    ["Valuation (3)", ["NO. 07", "NO. 08", "NO. 09"]],
    ["Macro & Markets (3)", ["NO. 10", "NO. 11", "NO. 12"]],
  ];
  for (const [name, nos] of filters) {
    const chip = b.getByRole("button", { name, exact: true });
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expect(b.getByText("3 of 12 Lessons")).toBeVisible();
    await expect(cards(page)).toHaveCount(3);
    for (const no of nos) await expect(cards(page).filter({ hasText: no })).toHaveCount(1);
  }
  await b.getByRole("button", { name: "All 12", exact: true }).click();
  await expect(b.getByText("12 of 12 Lessons")).toBeVisible();
  await expect(cards(page)).toHaveCount(12);
});

test("each card shows category, number, title, Steps, Slides and every Widget tag from the YAMLs", async ({
  page,
}) => {
  for (const l of catalog) {
    const card = cards(page).filter({ has: page.getByRole("button", { name: l.title, exact: true }) });
    await expect(card).toHaveCount(1);
    await expect(card).toContainText(`NO. ${String(l.lesson).padStart(2, "0")}`);
    await expect(card).toContainText(l.category);
    await expect(card).toContainText(l.hook);
    await expect(card).toContainText(`${l.stepCount} Steps`);
    await expect(card).toContainText(`${l.slideCount} Slides`);
    const tags = card.getByRole("list", { name: "Widgets" }).getByRole("listitem");
    await expect(tags).toHaveText(l.widgets);
  }
});

test("drawer lists the Lesson's Steps, traps focus, closes on Escape and returns focus to the card", async ({
  page,
}) => {
  const l7 = catalog.find((l) => l.lesson === 7)!;
  const opener = board(page).getByRole("button", { name: l7.title, exact: true });
  await opener.click();
  const drawer = page.getByRole("dialog", { name: new RegExp(l7.title.replace(/[()]/g, "\\$&")) });
  await expect(drawer).toBeVisible();

  const steps = drawer.getByRole("list", { name: "Steps" }).getByRole("listitem");
  await expect(steps).toHaveCount(12);
  await expect(steps.first()).toContainText("What is a promise worth?");
  await expect(steps.first()).toContainText("hook");
  await expect(steps.nth(3)).toContainText(l7.steps[3].title);

  await expect(drawer.getByRole("link", { name: "Start this Lesson" })).toHaveAttribute("href", "/lesson/7");
  await expect(drawer.getByRole("link", { name: "Sign in to save progress" })).toHaveAttribute("href", "/sign-in");

  for (let i = 0; i < 5; i++) {
    await page.keyboard.press("Tab");
    expect(await drawer.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();
});

test("every Lesson's drawer lists its Step count", async ({ page }) => {
  for (const l of catalog) {
    await board(page).getByRole("button", { name: l.title, exact: true }).click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByRole("list", { name: "Steps" }).getByRole("listitem")).toHaveCount(l.stepCount);
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  }
});

for (const [width, cols] of [
  [1280, 3],
  [800, 2],
  [375, 1],
] as const) {
  test(`grid is ${cols} column(s) at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#curriculum");
    const lefts = await cards(page).evaluateAll((els) =>
      els.slice(0, 3).map((e) => Math.round(e.getBoundingClientRect().left)),
    );
    expect(new Set(lefts).size).toBe(cols);
  });
}

for (const width of [375, 1280]) {
  test(`no horizontal overflow with the drawer open at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/#curriculum");
    await board(page).getByRole("button", { name: catalog[8].title, exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(over).toBe(false);
  });
}
