import { expect, test, type Page } from "@playwright/test";

/**
 * Quality sweep (#21): the whole journey in both themes at every width.
 * Each check walks the live DOM so new UI is covered without new tests.
 */

const PAGES = ["/", "/sign-in", "/lesson/7"] as const;
const WIDTHS = [375, 768, 1280, 1440, 1920];
const THEMES = ["dark", "light"] as const;

async function open(page: Page, path: string, theme: (typeof THEMES)[number] = "dark") {
  await page.addInitScript((t) => localStorage.setItem("fof-theme", t), theme);
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

/** Document and every Widget root: no horizontal overflow. Returns offenders. */
async function overflowing(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    const doc = document.documentElement;
    if (doc.scrollWidth > doc.clientWidth) out.push(`document ${doc.scrollWidth} > ${doc.clientWidth}`);
    for (const el of document.querySelectorAll<HTMLElement>("[data-widget]")) {
      if (el.offsetParent === null) continue;
      if (el.scrollWidth > el.clientWidth + 1) out.push(`${el.dataset.widget} ${el.scrollWidth} > ${el.clientWidth}`);
      const r = el.getBoundingClientRect();
      if (r.right > doc.clientWidth + 1 || r.left < -1) out.push(`${el.dataset.widget} sticks out of the viewport`);
    }
    return out;
  });
}

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    test(`no horizontal overflow on the document or any Widget root at ${width}px (${theme})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });

      await open(page, "/", theme);
      const tabs = page.locator("#widgets").getByRole("tab");
      await expect(tabs).toHaveCount(5);
      for (let i = 0; i < 5; i++) {
        await tabs.nth(i).click();
        expect(await overflowing(page), `/ Playground tab ${i}`).toEqual([]);
      }

      await page.goto("/sign-in");
      expect(await overflowing(page), "/sign-in").toEqual([]);

      await page.goto("/lesson/7");
      const tutor = page.getByRole("region", { name: "Tutor" });
      const cont = tutor.getByRole("button", { name: "Continue", exact: true });
      // Walk a few Steps so the Stage shows its Widgets.
      for (let step = 0; step < 4; step++) {
        await expect(cont).toBeEnabled({ timeout: 15_000 });
        expect(await overflowing(page), `/lesson/7 step ${step}`).toEqual([]);
        const stageTab = page.getByRole("tab", { name: /Stage/ });
        if (await stageTab.isVisible()) {
          await stageTab.click();
          expect(await overflowing(page), `/lesson/7 step ${step} Stage tab`).toEqual([]);
          await page.getByRole("tab", { name: /Tutor/ }).click();
        }
        await cont.click();
      }
    });
  }
}

for (const path of PAGES) {
  test(`reduced motion: no transition or animation longer than 0ms on ${path}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, path);
    const offenders = await page.evaluate(() => {
      const longest = (list: string) => Math.max(...list.split(",").map((s) => parseFloat(s) || 0));
      const out: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>("*")) {
        for (const pseudo of [null, "::before", "::after"]) {
          const cs = getComputedStyle(el, pseudo);
          const t = longest(cs.transitionDuration) + longest(cs.transitionDelay);
          const a = cs.animationName === "none" ? 0 : longest(cs.animationDuration) + longest(cs.animationDelay);
          if (t > 0 || a > 0) out.push(`${el.tagName.toLowerCase()}${pseudo ?? ""}.${el.className} t=${t} a=${a}`);
        }
      }
      return out.slice(0, 10);
    });
    expect(offenders).toEqual([]);
  });
}

for (const width of [375, 1280]) {
  for (const path of PAGES) {
    test(`touch targets are at least 44px on ${path} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, path);
      const small = await page.evaluate(() => {
        const sel = 'button, a[href], input, select, textarea, summary, [role="tab"], [role="radio"], [role="slider"], [role="button"], [tabindex="0"]';
        const out: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>(sel)) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue; // not rendered
          if (getComputedStyle(el).visibility === "hidden") continue;
          if (el.closest(".sr-only")) continue;
          // WCAG 2.5.5 inline exception: links inside running text.
          if (el.tagName === "A" && el.closest("p")) continue;
          // The hit area may be widened by an absolutely positioned ::before/::after
          // (`.hit-44`, or a card's stretched-link overlay).
          let w = r.width;
          let h = r.height;
          for (const pseudo of ["::before", "::after"]) {
            const ps = getComputedStyle(el, pseudo);
            if (ps.content === "none" || ps.position !== "absolute") continue;
            w = Math.max(w, parseFloat(ps.width) || 0);
            h = Math.max(h, parseFloat(ps.height) || 0);
          }
          if (w < 44 || h < 44) {
            const name = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40);
            out.push(`${el.tagName.toLowerCase()} "${name}" ${Math.round(r.width)}×${Math.round(r.height)}`);
          }
        }
        return out;
      });
      expect(small).toEqual([]);
    });
  }
}

/** Visible text nodes containing a digit whose element isn't tabular mono. */
async function plainNumerals(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent ?? "";
      if (!/\d/.test(text)) continue;
      const el = n.parentElement;
      if (!el || el.closest("script, style, .sr-only, [aria-hidden='true'] svg")) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden") continue;
      if (!cs.fontVariantNumeric.includes("tabular-nums") || !/mono/i.test(cs.fontFamily)) {
        const ctx = (el.parentElement?.textContent ?? "").trim().slice(0, 50);
        out.push(`"${text.trim().slice(0, 40)}" (${el.tagName.toLowerCase()} in "${ctx}")`);
      }
    }
    return out;
  });
}

test("every numeral is set in tabular mono numerals on / (all Playground Widgets)", async ({ page }) => {
  await open(page, "/");
  const tabs = page.locator("#widgets").getByRole("tab");
  for (let i = 0; i < 5; i++) {
    await tabs.nth(i).click();
    expect(await plainNumerals(page), `Playground tab ${i}`).toEqual([]);
  }
  // Quiz feedback (last tab) carries numbers too.
  await page.locator("#widgets").getByRole("button", { name: "Submit quiz" }).click();
  await expect(page.locator("#widgets").getByTestId(/^feedback-/).first()).toBeVisible();
  expect(await plainNumerals(page), "quiz feedback").toEqual([]);
});

test("every numeral is set in tabular mono numerals on /sign-in", async ({ page }) => {
  await open(page, "/sign-in");
  expect(await plainNumerals(page)).toEqual([]);
  await page.getByRole("radio", { name: "Create account" }).click();
  expect(await plainNumerals(page), "create").toEqual([]);
});

test("every numeral is set in tabular mono numerals on /lesson/7 as it advances", async ({ page }) => {
  await open(page, "/lesson/7");
  const cont = page.getByRole("region", { name: "Tutor" }).getByRole("button", { name: "Continue", exact: true });
  for (let step = 0; step < 6; step++) {
    await expect(cont).toBeEnabled({ timeout: 15_000 });
    expect(await plainNumerals(page), `step ${step}`).toEqual([]);
    await cont.click();
  }
});

test("the Lesson-screen right pane is the Stage, never canvas/board/panel", async ({ page }) => {
  await open(page, "/lesson/7");
  await expect(page.getByRole("region", { name: "Stage" })).toBeAttached();
  const words = await page.evaluate(() => {
    const screen = document.querySelector("[data-lesson-screen]") as HTMLElement;
    const labels = [...screen.querySelectorAll("[aria-label], [title]")].map(
      (el) => `${el.getAttribute("aria-label") ?? ""} ${el.getAttribute("title") ?? ""}`,
    );
    return [screen.innerText, ...labels].join("\n").match(/\b(canvas|board|panel)\b/gi) ?? [];
  });
  expect(words).toEqual([]);
});

for (const path of PAGES) {
  test(`no smooth gradients or glassmorphism on ${path}`, async ({ page }) => {
    for (const theme of THEMES) {
      await open(page, path, theme);
      const found = await page.evaluate(() => {
        // A hard-stop gradient (fill bar, hatch, chevron) pairs every colour change at one position.
        const smooth = (bg: string) => {
          for (const g of bg.match(/(?:repeating-)?(?:linear|radial|conic)-gradient\((?:[^()]|\([^()]*\))*\)/g) ?? []) {
            const stops = g
              .slice(g.indexOf("(") + 1, -1)
              .split(/,(?![^(]*\))/)
              .map((s) => s.trim())
              .filter((s) => /^(rgb|oklab|oklch|color|#|transparent)/.test(s))
              .map((s) => {
                const m = s.match(/^(.*\))\s+(.*)$|^(transparent)\s*(.*)$/);
                const color = m?.[1] ?? m?.[3] ?? s;
                const pos = (m?.[2] ?? m?.[4] ?? "").split(/\s+/).filter(Boolean);
                return { color, pos };
              });
            for (let i = 1; i < stops.length; i++) {
              const a = stops[i - 1];
              const b = stops[i];
              if (a.color === b.color) continue;
              if (a.pos.at(-1) === undefined || a.pos.at(-1) !== b.pos[0]) return true;
            }
          }
          return false;
        };
        const out: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>("*")) {
          const cs = getComputedStyle(el);
          if (smooth(cs.backgroundImage)) out.push(`gradient on ${el.tagName.toLowerCase()}.${el.className}`);
          if (cs.backdropFilter && cs.backdropFilter !== "none") out.push(`backdrop-filter on ${el.tagName.toLowerCase()}.${el.className}`);
        }
        if (/✨|✦|❇/.test(document.body.innerText)) out.push("sparkle glyph");
        return out;
      });
      expect(found, theme).toEqual([]);
    }
  });
}
