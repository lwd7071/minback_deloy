import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright E2E configuration for MinBack.
 * Runs against the local Next.js dev server.
 */
export default defineConfig({
  testDir: "./test/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1, // Sequential execution to prevent DB state collisions
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
  ],
  use: {
    baseURL:
      process.env.PLAYWRIGHT_BASE_URL ??
      process.env.PLAYWRIGHT_TEST_BASE_URL ??
      "http://127.0.0.1:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chrome",
      },
    },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
        url: "http://127.0.0.1:3100",
        reuseExistingServer: true,
        timeout: 120_000,
        env: {
          NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
            "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH",
          SUPABASE_SECRET_KEY: "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz",
          RATE_LIMIT_HMAC_SECRET: "a".repeat(32),
          APP_URL: "http://127.0.0.1:3100",
          CLOUDINARY_CLOUD_NAME: "e2e-placeholder",
          CLOUDINARY_API_KEY: "e2e-placeholder",
          CLOUDINARY_API_SECRET: "e2e-placeholder",
          PORT: "3100",
        },
      },
});
