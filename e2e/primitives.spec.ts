import { expect, test } from "@playwright/test";

// /design-system renders every shared primitive so they can be checked
// through the built app (no component-level test layer, per spec #8).

test("Slider: 44px hit area, aria-label, aria-valuetext, keyboard operable", async ({ page }) => {
  await page.goto("/design-system");
  const slider = page.getByRole("slider", { name: "Market yield" });
  const box = await slider.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await expect(slider).toHaveAttribute("aria-valuetext", "Market yield, 2.00 percent");
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "Market yield, 2.05 percent");
  await page.keyboard.press("PageUp");
  await expect(slider).not.toHaveAttribute("aria-valuetext", "Market yield, 2.05 percent");
});

test("Tabs: arrow keys move selection and focus", async ({ page }) => {
  await page.goto("/design-system");
  const first = page.getByRole("tab", { name: "Alpha" });
  await first.click();
  await page.keyboard.press("ArrowRight");
  const second = page.getByRole("tab", { name: "Beta" });
  await expect(second).toHaveAttribute("aria-selected", "true");
  await expect(second).toBeFocused();
  await expect(page.getByRole("tabpanel")).toHaveText(/Beta panel/);
  await page.keyboard.press("ArrowLeft");
  await expect(first).toHaveAttribute("aria-selected", "true");
});

test("SegmentedControl: arrow keys select", async ({ page }) => {
  await page.goto("/design-system");
  const group = page.getByRole("radiogroup", { name: "Maturity" });
  await group.getByRole("radio", { name: "10y" }).click();
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("radio", { name: "30y" })).toHaveAttribute("aria-checked", "true");
  await expect(group.getByRole("radio", { name: "30y" })).toBeFocused();
});

test("Dialog: traps focus, closes on Escape, restores focus to opener", async ({ page }) => {
  await page.goto("/design-system");
  const opener = page.getByRole("button", { name: "Open dialog" });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Example dialog" });
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    const inside = await dialog.evaluate((d) => d.contains(document.activeElement));
    expect(inside).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("Drawer: closes on Escape and restores focus", async ({ page }) => {
  await page.goto("/design-system");
  const opener = page.getByRole("button", { name: "Open drawer" });
  await opener.click();
  await expect(page.getByRole("dialog", { name: "Example drawer" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Example drawer" })).toBeHidden();
  await expect(opener).toBeFocused();
});

test("Popover: opens on click, Escape closes and returns focus", async ({ page }) => {
  await page.goto("/design-system");
  const trigger = page.getByRole("button", { name: "Slide 7.5" });
  await trigger.click();
  const pop = page.getByRole("dialog", { name: "Slide 7.5 excerpt" });
  await expect(pop).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(pop).toBeHidden();
  await expect(trigger).toBeFocused();
});

for (const width of [375, 1280]) {
  test(`no horizontal overflow on /design-system at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/design-system");
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(over).toBe(false);
  });
}
