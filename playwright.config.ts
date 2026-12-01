import { defineConfig, devices } from "@playwright/test";

// Override with E2E_PORT when several worktrees run e2e at once.
const PORT = Number(process.env.E2E_PORT ?? 3107);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Desktop Chrome"],
  },
  projects: [{ name: "chromium" }],
  webServer: {
    // Tests run against the built app with the stub auth adapter:
    // `npm run build:e2e` first. Blank Clerk keys so .env.local doesn't turn Clerk on.
    command: `npx next start -p ${PORT}`,
    env: { NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "", CLERK_SECRET_KEY: "" },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
