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
    // Tests run against the built app: `npm run build` first.
    command: `npx next start -p ${PORT}`,
    // Skip the Clerk proxy so tests don't round-trip to Clerk (see proxy.ts).
    env: { E2E_DISABLE_CLERK: "1" },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
