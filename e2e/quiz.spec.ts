import { expect, test, type Page } from "@playwright/test";

async function openQuiz(page: Page) {
  await page.goto("/");
  const section = page.locator("#widgets");
  await section.getByRole("tab", { name: "Quiz" }).click();
  const widget = section.locator('[data-widget="quiz"]');
  await expect(widget).toBeVisible();
  return { section, widget };
}

test.describe("quiz Widget", () => {
  test("shows a ranking question and a pricing question with all four Widget Actions", async ({ page }) => {
    const { widget } = await openQuiz(page);
    const ranking = widget.getByRole("radiogroup", { name: /Rank them/ });
    await expect(ranking.getByRole("radio")).toHaveCount(4);
    await expect(widget.getByRole("textbox", { name: /Price Damodaran's BBB bond/ })).toBeVisible();
    const actions = widget.getByRole("group", { name: "Widget Actions" });
    await expect(actions.getByRole("button", { name: "Submit quiz" })).toBeVisible();
    await expect(actions.getByRole("button", { name: "Continue →" })).toBeVisible();
  });

  test("Choose an option, Submit quiz: instant structured feedback per question", async ({ page }) => {
    const { widget } = await openQuiz(page);
    await widget.getByRole("radio", { name: "30-year 6% → 30-year 3% → 5-year 3%" }).check();
    await expect(widget.getByTestId("last-action")).toContainText("▸ Chose:");
    await widget.getByRole("textbox", { name: /Price Damodaran's BBB bond/ }).fill("899.30");
    await widget.getByRole("button", { name: "Submit quiz" }).click();

    await expect(widget.getByTestId("readout-score")).toContainText("0 of 2 correct");
    await expect(widget.getByTestId("feedback-q1")).toContainText("Not quite");
    await expect(widget.getByTestId("feedback-q2")).toContainText("Not quite");
    await expect(widget.getByTestId("feedback-q2")).toContainText("$899.86 ± $0.50");
    await expect(widget.getByTestId("last-action")).toContainText("▸ Submit quiz");

    // Editing an answer clears the stale grade.
    await widget.getByRole("radio", { name: "30-year 3% → 30-year 6% → 5-year 3%" }).check();
    await expect(widget.getByTestId("feedback-q1")).toHaveCount(0);
    await widget.getByRole("button", { name: "Submit quiz" }).click();
    await expect(widget.getByTestId("feedback-q1")).toContainText("Correct");
    await expect(widget.getByTestId("readout-score")).toContainText("1 of 2 correct");
  });

  test("Explain this and Continue unlock after grading", async ({ page }) => {
    const { widget } = await openQuiz(page);
    const explain = widget.getByRole("button", { name: "Explain this: BBB bond price" });
    await expect(explain).toBeDisabled();
    await expect(widget.getByRole("button", { name: "Continue →" })).toBeDisabled();

    await widget.getByRole("button", { name: "Submit quiz" }).click();
    await explain.click();
    await expect(widget.getByTestId("explanation-q2")).toContainText("4.25%");
    await expect(widget.getByTestId("last-action")).toContainText("▸ Explain this: BBB bond price");

    await widget.getByRole("button", { name: "Continue →" }).click();
    await expect(widget.getByTestId("last-action")).toContainText("▸ Continue");
  });

  test("a Slide Citation opens the Slide excerpt", async ({ page }) => {
    const { widget } = await openQuiz(page);
    await widget.getByRole("button", { name: "Slide 7.10" }).click();
    const card = page.getByRole("dialog", { name: "Slide 7.10: Pricing a bond with default risk" });
    await expect(card).toBeVisible();
    await expect(card).toContainText("$899.87");
  });

  test("Load Damodaran's Example fills the Slides' answers, which grade 2 of 2", async ({ page }) => {
    const { widget } = await openQuiz(page);
    await widget.getByRole("button", { name: "Load Damodaran's Example" }).click();
    await expect(widget.getByRole("radio", { name: "30-year 3% → 30-year 6% → 5-year 3%" })).toBeChecked();
    await expect(widget.getByRole("textbox", { name: /Price Damodaran's BBB bond/ })).toHaveValue("899.87");
    await widget.getByRole("button", { name: "Submit quiz" }).click();
    await expect(widget.getByTestId("readout-score")).toContainText("2 of 2 correct");

    await widget.getByRole("button", { name: "Reset" }).click();
    await expect(widget.getByRole("textbox", { name: /Price Damodaran's BBB bond/ })).toHaveValue("");
    await expect(widget.getByTestId("readout-score")).toHaveCount(0);
  });

  for (const width of [320, 375]) {
    test(`no overflow at ${width}px after grading`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const { section, widget } = await openQuiz(page);
      await section.getByRole("radio", { name: "Compact Split" }).click();
      await widget.getByRole("button", { name: "Load Damodaran's Example" }).click();
      await widget.getByRole("button", { name: "Submit quiz" }).click();
      await widget.getByRole("button", { name: "Explain this: rate-sensitivity ranking" }).click();
      const { sw, cw } = await widget.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
      expect(sw).toBeLessThanOrEqual(cw);
      const doc = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(doc).toBeLessThanOrEqual(0);
    });
  }
});
