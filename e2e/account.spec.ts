import { expect, test } from "@playwright/test";

// Flows that need a real Supabase project and a confirmed TEST account.
// Set E2E_EMAIL and E2E_PASSWORD (never an admin account) to run them.
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;
test.skip(!email || !password, "E2E_EMAIL / E2E_PASSWORD not set");

test.beforeEach(async ({ page }) => {
  await page.goto("/fr/sign-in");
  await page.locator('input[name="email"]').fill(email!);
  await page.locator('input[name="password"]').fill(password!);
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/\/fr\/account/);
});

test("form input survives a reload (autosave) and city search ignores accents", async ({ page }) => {
  await page.goto("/fr/create/group");
  await page.locator('input[name="title"]').fill("Groupe test autosave");
  const city = page.getByRole("combobox", { name: /Ville/ });
  await city.fill("neguac");
  await page.getByRole("option", { name: /Néguac/ }).click();
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.locator('input[name="title"]')).toHaveValue("Groupe test autosave");
  await expect(city).toHaveValue("Néguac");
  await page.getByRole("button", { name: "Recommencer" }).click();
  await expect(page.locator('input[name="title"]')).toHaveValue("");
});

test("my account lists my listings and settings", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/fr/account/settings");
  await expect(page.locator('input[name="display_name"]')).toBeVisible();
});
