import { defineConfig, devices } from "@playwright/test";

// Browser tests. Uses the Chrome already installed on the machine (no browser download).
//   npm run e2e                     -> reuses `npm run dev` on port 3000 if it is running, otherwise starts it
//   (Next.js allows only one `next dev` per folder: if yours runs on another port, set E2E_BASE_URL)
//   E2E_BASE_URL=https://... npm run e2e   -> runs against a deployed site (e.g. a Vercel preview)
// Tests that need a real Supabase account run only when E2E_EMAIL and E2E_PASSWORD are set
// (use a dedicated test account, never an admin account).
const port = 3000;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL, channel: "chrome", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: `npm run dev -- -p ${port}`, url: `${baseURL}/fr`, reuseExistingServer: true, timeout: 180_000 },
});
