import { expect, test, type Page, type Route } from "@playwright/test";

/*
 * The app is built without Clerk keys, so it uses the stub auth adapter, which
 * speaks a Clerk-FAPI-shaped protocol to /__auth-stub/*. These tests mock that
 * network edge (status + `{ errors: [{ code, message, long_message }] }`).
 */
type StubReply = { status?: number; body: unknown; delayMs?: number };

async function stubAuth(page: Page, replies: Record<string, StubReply>) {
  const calls: string[] = [];
  await page.route("**/__auth-stub/**", async (route: Route) => {
    const action = new URL(route.request().url()).pathname.split("/").pop()!;
    calls.push(action);
    const reply = replies[action];
    if (!reply) return route.fulfill({ status: 404, body: "not stubbed" });
    if (reply.delayMs) await new Promise((r) => setTimeout(r, reply.delayMs));
    await route.fulfill({ status: reply.status ?? 200, contentType: "application/json", body: JSON.stringify(reply.body) });
  });
  return calls;
}

const clerkError = (status: number, code: string): StubReply => ({
  status,
  body: { errors: [{ code, message: `raw ${code}`, long_message: `Raw ${code}` }] },
});

/** Our banner; Next's route announcer is also role=alert but stays empty on a fresh load. */
const authAlert = (page: Page) => page.getByRole("alert").filter({ hasText: /\S/ });

const form = (page: Page) => page.getByRole("form", { name: /Sign in|Create account/ });

async function fill(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
}

test.describe("/sign-in", () => {
  test("defaults to Sign in; the toggle switches to Create account and back", async ({ page }) => {
    await page.goto("/sign-in");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pick up right where you left off.");
    await page.getByRole("radio", { name: "Create account" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Start Lesson 1.");
    await expect(page).toHaveURL(/[?&]mode=create/);
    await expect(page.getByRole("button", { name: "Create account", exact: true })).toBeVisible();
    await page.getByRole("radio", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pick up right where you left off.");
    await expect(page).not.toHaveURL(/mode=create/);
  });

  test("?mode=create opens Create account", async ({ page }) => {
    await page.goto("/sign-in?mode=create");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Start Lesson 1.");
    await expect(page.getByRole("radio", { name: "Create account" })).toHaveAttribute("aria-checked", "true");
  });

  test("has the brand mark, a back-to-home link and a logical tab order", async ({ page }) => {
    await page.goto("/sign-in");
    await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    await page.getByRole("link", { name: "Back to home" }).focus();
    const order = [
      page.getByRole("button", { name: /^Switch to (light|dark) theme$/ }),
      page.getByRole("radio", { name: "Sign in" }),
      page.getByRole("button", { name: "Continue with Google" }),
      page.getByRole("button", { name: "Continue with GitHub" }),
      page.getByLabel("Email"),
      page.getByLabel("Password", { exact: true }),
      page.getByRole("button", { name: "Show password" }),
      page.getByRole("button", { name: "Sign in", exact: true }),
      page.getByRole("button", { name: "Email me a magic link instead" }),
      page.getByRole("link", { name: "Continue as guest preview →" }),
    ];
    for (const el of order) {
      await page.keyboard.press("Tab");
      await expect(el).toBeFocused();
    }
  });

  test("inline validation flags a bad email", async ({ page }) => {
    await page.goto("/sign-in");
    const email = page.getByLabel("Email");
    await email.fill("ada@");
    await email.blur();
    const error = page.getByText("Enter a valid email address, like name@example.com.");
    await expect(error).toBeVisible();
    await expect(email).toHaveAttribute("aria-invalid", "true");
    const describedBy = (await email.getAttribute("aria-describedby")) ?? "";
    expect(describedBy.split(" ")).toContain(await error.getAttribute("id"));
    await email.fill("ada@example.com");
    await expect(email).not.toHaveAttribute("aria-invalid", "true");
    await expect(error).toBeHidden();
  });

  test("inline validation flags a short password on Create account, without calling auth", async ({ page }) => {
    const calls = await stubAuth(page, {});
    await page.goto("/sign-in?mode=create");
    await fill(page, "ada@example.com", "short");
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    const password = page.getByLabel("Password", { exact: true });
    await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
    await expect(password).toHaveAttribute("aria-invalid", "true");
    await expect(password).toBeFocused();
    expect(calls).toEqual([]);
  });

  test("show/hide password toggles visibility", async ({ page }) => {
    await page.goto("/sign-in");
    const password = page.getByLabel("Password", { exact: true });
    await password.fill("hunter22");
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(password).toHaveAttribute("type", "password");
  });

  test("shows a spinner while signing in, then a dismissible error banner", async ({ page }) => {
    await stubAuth(page, { password: { ...clerkError(422, "form_password_incorrect"), delayMs: 600 } });
    await page.goto("/sign-in");
    await fill(page, "ada@example.com", "wrongpass");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(form(page).getByRole("button", { name: "Signing in…" })).toHaveAttribute("aria-busy", "true");
    const banner = authAlert(page);
    await expect(banner).toContainText("That email and password don't match.");
    await banner.getByRole("button", { name: "Dismiss" }).click();
    await expect(banner).toBeHidden();
  });

  test("a not-allowed error shows the invite-only state", async ({ page }) => {
    await stubAuth(page, { password: clerkError(403, "not_allowed_access") });
    await page.goto("/sign-in");
    await fill(page, "stranger@example.com", "whatever1");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    const state = authAlert(page);
    await expect(state).toContainText("This beta is invite-only — request access");
    // Request access is a mailto when NEXT_PUBLIC_REQUEST_ACCESS_EMAIL is set, else a static note.
    const link = state.getByRole("link", { name: "Request access" });
    if (await link.count()) await expect(link).toHaveAttribute("href", /^mailto:/);
    else await expect(state).toContainText("ask the person who invited you");
  });

  test("Invite-only sign-up mode (sign_up_mode_restricted) shows the invite-only state", async ({ page }) => {
    await stubAuth(page, { password: clerkError(403, "sign_up_mode_restricted") });
    await page.goto("/sign-in?mode=create");
    await fill(page, "stranger@example.com", "longenough");
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await expect(authAlert(page)).toContainText("This beta is invite-only — request access");
  });

  test("OAuth not-allowed also maps to invite-only", async ({ page }) => {
    await stubAuth(page, { oauth: clerkError(403, "not_allowed_access") });
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Continue with GitHub" }).click();
    await expect(authAlert(page)).toContainText("This beta is invite-only — request access");
  });

  test("magic link: validates the email, then says to check your inbox", async ({ page }) => {
    await stubAuth(page, { "email-link": { body: { status: "email_link_sent" } } });
    await page.goto("/sign-in");
    await page.getByRole("button", { name: "Email me a magic link instead" }).click();
    await expect(page.getByText("Enter your email address.")).toBeVisible();
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByRole("button", { name: "Email me a magic link instead" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Check your email" })).toContainText("ada@example.com");
  });

  test("successful sign-in lands on the Lesson screen with the learner's name and no guest banner", async ({ page }) => {
    await stubAuth(page, { password: { body: { status: "complete", user: { first_name: "Ada" } } } });
    await page.goto("/sign-in");
    await fill(page, "ada@example.com", "correct-horse");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/lesson\/7$/);
    await expect(page.getByText("Signed in as Ada")).toBeVisible();
    await expect(page.getByText("Guest preview — sign in to save progress")).toBeHidden();
  });

  test("create account with an emailed code lands on the Lesson screen", async ({ page }) => {
    await stubAuth(page, {
      password: { body: { status: "needs_email_code" } },
      "verify-email-code": { body: { status: "complete", user: { first_name: "Grace" } } },
    });
    await page.goto("/sign-in?mode=create");
    await fill(page, "grace@example.com", "longenough");
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await page.getByLabel("Verification code").fill("424242");
    await page.getByRole("button", { name: "Verify email" }).click();
    await expect(page).toHaveURL(/\/lesson\/7$/);
    await expect(page.getByText("Signed in as Grace")).toBeVisible();
  });

  test("an unconfigured deployment explains itself instead of failing silently", async ({ page }) => {
    await stubAuth(page, {}); // every call 404s, like a build without Clerk keys and no mock
    await page.goto("/sign-in");
    await fill(page, "ada@example.com", "whatever1");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(authAlert(page)).toContainText("Sign-in isn't available on this deployment yet.");
  });

  test("guest link lands on the Lesson screen with the guest banner", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByRole("link", { name: "Continue as guest preview →" }).click();
    await expect(page).toHaveURL(/\/lesson\/7\?guest=1$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Lesson 07");
    const banner = page.getByText("Guest preview — sign in to save progress");
    await expect(banner).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in" }).first()).toHaveAttribute("href", /\/sign-in/);
  });

  test("specimen panel: progress snapshot, interactive curve and a clickable Slide Citation", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/sign-in");
    const panel = page.getByRole("complementary", { name: "Lesson 7 preview" });
    await expect(panel).toContainText("Lesson 7 · Step 4 of 12 · Yield to maturity");
    const price = panel.getByTestId("specimen-price");
    const before = await price.textContent();
    const slider = panel.getByRole("slider", { name: "Yield" });
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(price).not.toHaveText(before ?? "");
    const pill = panel.getByRole("button", { name: /^Slide 7\.\d$/ });
    await pill.click();
    await expect(page.getByRole("dialog", { name: /^Slide 7\.\d: / })).toBeVisible();
    const insight = panel.getByRole("group", { name: "Damodaran insight" });
    const first = await insight.textContent();
    await page.keyboard.press("Escape");
    await panel.getByRole("button", { name: "Next insight" }).click();
    await expect(insight).not.toHaveText(first ?? "");
  });

  test("on mobile the form comes before the specimen panel", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/sign-in");
    const formBox = await form(page).boundingBox();
    const panelBox = await page.getByRole("complementary", { name: "Lesson 7 preview" }).boundingBox();
    expect(formBox && panelBox && formBox.y < panelBox.y).toBe(true);
  });
});

test.describe("Lesson screen viewer state", () => {
  test("signed-in learners see their name and no guest banner", async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem("fof-auth-stub-user", JSON.stringify({ name: "Ada" })));
    await page.goto("/lesson/7");
    await expect(page.getByText("Signed in as Ada")).toBeVisible();
    await expect(page.getByText("Guest preview — sign in to save progress")).toBeHidden();
  });

  test("guests see the banner on any Lesson, with or without ?guest=1", async ({ page }) => {
    await page.goto("/lesson/3");
    await expect(page.getByText("Guest preview — sign in to save progress")).toBeVisible();
  });
});

const WIDTHS = [375, 768, 1280, 1440, 1920];
for (const theme of ["dark", "light"] as const) {
  for (const width of WIDTHS) {
    test(`no horizontal overflow on /sign-in and guest /lesson/7 at ${width}px (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("fof-theme", t), theme);
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/sign-in", "/sign-in?mode=create", "/lesson/7?guest=1"]) {
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(scrollWidth, path).toBeLessThanOrEqual(clientWidth);
      }
    });
  }
}
