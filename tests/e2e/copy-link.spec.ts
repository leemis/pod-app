import { expect, test, type APIRequestContext, type BrowserContext, type Page } from "@playwright/test";

// STR-7: Copy link on the song page (REQ-8 AC5, REQ-9, REQ-12), as in docs/mockup.html#maker-song
// and #maker-copy-blocked. Runs at 1280 and 390 (playwright.config.ts).

const NOTES = [
  "Q1 launch sync, Dec 14.",
  "The beta launch moves to Feb 3 so QA can finish the payments fixes.",
  "Priya owns the onboarding checklist and the first draft is due Friday.",
  "Support gets a shared inbox before launch day.",
  "Dark mode is cut from this release.",
  "Next sync is Tuesday at 10 AM.",
].join("\n");

const BLOCKED_LABEL = "Copy this link to share your song.";

async function makeByApi(request: APIRequestContext, baseURL: string): Promise<string> {
  const res = await request.post("/api/songs", { headers: { origin: baseURL }, data: { notes: NOTES, genre: "country" } });
  expect(res.status()).toBe(201);
  return (await res.json()).code;
}

async function openSong(page: Page, code: string) {
  await page.goto(`/s/${code}`);
  await expect(page.locator("ol.list > li.list-item").first()).toBeVisible();
}

async function allowClipboard(context: BrowserContext, baseURL: string) {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
}

const copyButton = (page: Page) => page.getByRole("button", { name: "Copy link" });
const toasts = (page: Page) => page.locator(".toast:visible");
const readClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

async function expectFallbackField(page: Page, link: string) {
  const field = page.getByRole("textbox", { name: BLOCKED_LABEL });
  await expect(field).toBeVisible();
  await expect(field).toHaveValue(link);
  await expect(field).toHaveAttribute("readonly", "");
  await expect(field).toBeFocused();
  const selection = await field.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd]);
  expect(selection).toEqual([0, link.length]);
  await expect(toasts(page)).toHaveCount(0);
}

test("Copy link with clipboard permission copies the song's full link and shows 'Link copied'", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  const code = await makeByApi(request, baseURL!);
  await allowClipboard(context, baseURL!);
  await openSong(page, code);

  await copyButton(page).click();
  await expect(toasts(page)).toHaveCount(1);
  await expect(toasts(page)).toHaveText("Link copied");
  await expect(page.getByRole("status").filter({ hasText: "Link copied" })).toHaveCount(1);
  expect(await readClipboard(page)).toBe(`${baseURL}/s/${code}`);
  await expect(page.getByRole("textbox", { name: BLOCKED_LABEL })).toHaveCount(0);
});

test("a rejected clipboard write shows the full link, selected, in a read-only field", async ({
  page,
  request,
  baseURL,
}) => {
  const code = await makeByApi(request, baseURL!);
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, "writeText", {
      configurable: true,
      value: () => Promise.reject(new DOMException("Write permission denied.", "NotAllowedError")),
    });
  });
  await openSong(page, code);

  await copyButton(page).click();
  await expectFallbackField(page, `${baseURL}/s/${code}`);
});

test("a browser with no Clipboard API shows the same fallback field", async ({ page, request, baseURL }) => {
  const code = await makeByApi(request, baseURL!);
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "clipboard", { configurable: true, get: () => undefined });
  });
  await openSong(page, code);

  await copyButton(page).click();
  await expectFallbackField(page, `${baseURL}/s/${code}`);
});

test("pressing Copy link twice shows one toast at a time and the link stays correct", async ({
  page,
  context,
  request,
  baseURL,
}) => {
  const code = await makeByApi(request, baseURL!);
  await allowClipboard(context, baseURL!);
  await openSong(page, code);

  await copyButton(page).click();
  await expect(toasts(page)).toHaveCount(1);
  await copyButton(page).click();
  await expect(toasts(page)).toHaveCount(1);
  await expect(toasts(page)).toHaveText("Link copied");
  await expect(page.locator(".toast")).toHaveCount(1);
  expect(await readClipboard(page)).toBe(`${baseURL}/s/${code}`);
});

test("the toast goes away on its own", async ({ page, context, request, baseURL }) => {
  const code = await makeByApi(request, baseURL!);
  await allowClipboard(context, baseURL!);
  await openSong(page, code);

  await copyButton(page).click();
  await expect(toasts(page)).toHaveCount(1);
  await expect(toasts(page)).toHaveCount(0, { timeout: 10_000 });
});

test("by keyboard: Copy link is reachable, a 44 px target, and the fallback field is not cut off", async ({
  page,
  request,
  baseURL,
}) => {
  const code = await makeByApi(request, baseURL!);
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "clipboard", { configurable: true, get: () => undefined });
  });
  await openSong(page, code);

  const button = copyButton(page);
  const box = (await button.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.width).toBeGreaterThanOrEqual(44);

  let reached = false;
  for (let i = 0; i < 12 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await button.evaluate((el) => el === document.activeElement);
  }
  expect(reached).toBe(true);
  await page.keyboard.press("Enter");

  const link = `${baseURL}/s/${code}`;
  await expectFallbackField(page, link);

  const vw = page.viewportSize()!.width;
  const field = page.getByRole("textbox", { name: BLOCKED_LABEL });
  for (const el of [field, page.getByText(BLOCKED_LABEL, { exact: true })]) {
    const b = (await el.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(vw);
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("on a phone width the toast fits on screen", async ({ page, context, request, baseURL }) => {
  const code = await makeByApi(request, baseURL!);
  await allowClipboard(context, baseURL!);
  await openSong(page, code);

  await copyButton(page).click();
  const toast = toasts(page);
  await expect(toast).toHaveCount(1);
  const b = (await toast.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
  expect(b.y + b.height).toBeLessThanOrEqual(vp.height);
});
