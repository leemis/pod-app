import { expect, test } from "@playwright/test";

// BUG-16: on a song page Make your own is a text link in the shared app bar, as the mockup's
// song page shows (docs/mockup.html#maker-song, #teammate-song), not a button in the page head.
// Runs at 1280 and 390 (playwright.config.ts).

const NOTES = [
  "Q1 launch sync, Dec 14.",
  "The beta launch moves to Feb 3 so QA can finish the payments fixes.",
  "Priya owns the onboarding checklist and the first draft is due Friday.",
  "Support gets a shared inbox before launch day.",
].join("\n");

test("Make your own sits in the app bar on the song page, and only there", async ({ page, request, baseURL }) => {
  const res = await request.post("/api/songs", { headers: { origin: baseURL! }, data: { notes: NOTES, genre: "pop" } });
  expect(res.status()).toBe(201);
  const { code } = await res.json();

  await page.goto(`/s/${code}`);
  await expect(page.locator("ol.list > li.list-item").first()).toBeVisible();

  const inBar = page.locator(".appbar").getByRole("link", { name: "Make your own" });
  await expect(inBar).toBeVisible();
  await expect(inBar).toHaveAttribute("href", "/");
  await expect(page.locator(".page-head").getByRole("link", { name: "Make your own" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Make your own" })).toHaveCount(1);

  const box = (await inBar.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);

  // The link belongs to song pages: following it to the make page leaves the app bar without it.
  await inBar.click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(".appbar").getByRole("link", { name: "Make your own" })).toHaveCount(0);

  // The not-found page keeps its own Make your own button and an app bar without one.
  await page.goto("/s/doesnotexist");
  await expect(page.getByRole("heading", { level: 1, name: "We can't find this song" })).toBeVisible();
  await expect(page.locator(".appbar").getByRole("link", { name: "Make your own" })).toHaveCount(0);
});
