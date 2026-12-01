import { expect, test } from "@playwright/test";

test.describe("landing: nav and hero", () => {
  test("nav shows brand, anchors, CTAs and theme toggle", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav.getByRole("link", { name: /Foundations of Finance/ })).toBeVisible();
    for (const [name, hash] of [
      ["How it works", "#how-it-works"],
      ["Widgets", "#widgets"],
      ["Curriculum", "#curriculum"],
    ]) {
      const link = nav.getByRole("link", { name, exact: true });
      await expect(link).toHaveAttribute("href", `/${hash}`);
    }
    await expect(nav.getByRole("link", { name: "Start Lesson 1" })).toHaveAttribute("href", "/lesson/1");
    await expect(nav.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/sign-in");
    await expect(nav.getByRole("button", { name: /Switch to (light|dark) theme/ })).toBeVisible();
  });

  test("hero copy renders as specced", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("12 Sessions · Aswath Damodaran · Interactive Tutor")).toBeVisible();
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveText(/Understand finance\.\s*Don.t memorize it\./);
    await expect(page.getByRole("link", { name: "Start learning free" })).toHaveAttribute("href", "/lesson/1");
    await expect(page.getByRole("link", { name: "Explore the 12 Widgets" })).toHaveAttribute("href", "/#widgets");
    await expect(page.getByText("No formulas up front · Every answer cited to the Slide")).toBeVisible();
  });

  test("anchor targets exist for every nav link", async ({ page }) => {
    await page.goto("/");
    for (const id of ["how-it-works", "widgets", "curriculum"]) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
  });
});
