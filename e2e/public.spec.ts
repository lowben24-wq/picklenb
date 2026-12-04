import { expect, test } from "@playwright/test";

// Public pages: work without a Supabase project (lists are simply empty).

test("root redirects to the browser language", async ({ browser, baseURL }) => {
  const fr = await browser.newContext({ locale: "fr-CA", baseURL });
  const p1 = await fr.newPage();
  await p1.goto("/");
  await expect(p1).toHaveURL(/\/fr$/);
  await fr.close();
  const en = await browser.newContext({ locale: "en-CA", baseURL });
  const p2 = await en.newPage();
  await p2.goto("/");
  await expect(p2).toHaveURL(/\/en$/);
  await en.close();
});

test("header shows the four sections, the FR/EN switch and sign-up", async ({ page }) => {
  await page.goto("/fr/groups");
  const nav = page.getByRole("navigation", { name: "Main" });
  for (const href of ["/fr/tournaments/official", "/fr/tournaments/community", "/fr/groups", "/fr/clubs"]) {
    await expect(nav.locator(`a[href="${href}"]`)).toBeVisible();
  }
  await expect(nav.locator('a[href="/fr/groups"]')).toHaveAttribute("aria-current", "page");
  await expect(page.locator('a[href="/fr/sign-up"]')).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "Créer une annonce" }).filter({ visible: true })).toHaveCount(1);
  // the language switch keeps the current page
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/groups$/);
  await expect(page.locator("html")).toHaveAttribute("lang", /en/);
});

test("no horizontal scroll on the home page", async ({ page }) => {
  await page.goto("/fr");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("past tournaments page exists and is linked", async ({ page }) => {
  await page.goto("/fr/tournaments/official");
  await page.getByRole("link", { name: /Tournois passés/ }).first().click();
  await expect(page).toHaveURL(/\/fr\/tournaments\/past/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("passés");
  // indexable, with hreflang alternates
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/fr\/tournaments\/past$/);
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
});

test("private pages redirect to sign-in", async ({ page }) => {
  await page.goto("/fr/account");
  await expect(page).toHaveURL(/\/fr\/sign-in\?next=%2Ffr%2Faccount/);
  await page.goto("/fr/create/group");
  await expect(page).toHaveURL(/\/fr\/sign-in/);
});

test("sign-up requires age and terms consent", async ({ page }) => {
  await page.goto("/fr/sign-up");
  const box = page.locator('input[name="terms"]');
  await expect(box).toHaveAttribute("required", "");
  await expect(page.getByText(/au moins 16 ans/)).toBeVisible();
});

test("legal pages cover the essentials", async ({ page }) => {
  await page.goto("/fr/privacy");
  for (const s of ["Responsable", "Cookies et stockage local", "Fournisseurs", "Vos droits", "LPRPDE", "Commissariat"]) {
    await expect(page.getByText(s).first()).toBeVisible();
  }
  await page.goto("/en/terms");
  for (const s of ["16 years old", "Past tournaments", "Reporting content", "Last updated"]) {
    await expect(page.getByText(s).first()).toBeVisible();
  }
});

test("security headers are set", async ({ request }) => {
  const res = await request.get("/fr");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBeTruthy();
});

test("sitemap lists both languages and the past tournaments page", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/fr/tournaments/past");
  expect(xml).toContain("/en/tournaments/past");
  expect(xml).toContain('hreflang="fr-CA"');
});

test("unknown pages return 404", async ({ request }) => {
  const res = await request.get("/fr/this-page-does-not-exist");
  expect(res.status()).toBe(404);
});
