import { expect, test } from "@playwright/test";

test("the make page shows the placeholder in the Clarity layout with no horizontal scroll", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Notes to Song");
  await expect(page.getByRole("heading", { level: 1, name: "Turn your notes into a song" })).toBeVisible();
  await expect(page.locator(".appbar .brand")).toHaveText("Notes to Song");

  // The Clarity tokens and components are loaded, then app.css for layout.
  const ground = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--color-ground").trim(),
  );
  expect(ground).not.toBe("");
  await expect(page.locator("main.page")).toHaveCSS("max-width", "720px");

  // Dark mode follows the device.
  expect(await page.locator("html").getAttribute("data-theme")).toBeNull();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("the health check answers with the commit", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ status: "ok", commit: expect.any(String) });
});
