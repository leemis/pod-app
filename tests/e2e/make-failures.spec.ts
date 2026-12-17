import { expect, test, type Page } from "@playwright/test";

// STR-6: a failed make keeps the notes and genre and offers Try again (REQ-7 AC4, REQ-11, REQ-12).
// docs/mockup.html#maker-make-failed and #maker-offline. Runs at 1280 and 390 (playwright.config.ts).

const MAKE_FAILED = "We couldn't make your song this time. Your notes are still here — try again.";
const OFFLINE = "We can't reach the server. Check your connection and try again.";
const SONG_URL = /\/s\/[A-Za-z0-9]{10}$/;

const NOTES = [
  "Q1 launch sync, Dec 14.",
  "The beta launch moves to Feb 3 so QA can finish the payments fixes.",
  "Priya owns the onboarding checklist and the first draft is due Friday.",
  "Support gets a shared inbox before launch day.",
  "Next sync is Tuesday at 10 AM.",
].join("\n");

const notes = (page: Page) => page.getByRole("textbox", { name: "Your notes" });
const makeButton = (page: Page) => page.getByRole("button", { name: "Make my song" });
const tile = (page: Page, name: string) => page.locator("label.genre", { hasText: name });
const radio = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
const alert = (page: Page) => page.locator('.alert[role="alert"]');
const tryAgain = (page: Page) => alert(page).getByRole("button", { name: "Try again" });

async function fillAndMake(page: Page, genre: string, text = NOTES) {
  await page.goto("/");
  await notes(page).fill(text);
  await tile(page, genre).click();
  await makeButton(page).click();
}

/** Back on the make page with the notes and genre as they were. */
async function expectKept(page: Page, genre: string, text = NOTES) {
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Turn your notes into a song" })).toBeVisible();
  await expect(notes(page)).toHaveValue(text);
  await expect(radio(page, genre)).toBeChecked();
  await expect(makeButton(page)).toBeEnabled();
}

/** Bodies of every POST /api/songs the page sends. */
function recordPosts(page: Page): string[] {
  const bodies: string[] = [];
  page.on("request", (req) => {
    if (req.method() === "POST" && new URL(req.url()).pathname === "/api/songs") bodies.push(req.postData() ?? "");
  });
  return bodies;
}

/** The first POST /api/songs answers 500 { error: { code: "internal" } }; later ones reach the server. */
async function failFirstPost(page: Page) {
  let failed = false;
  await page.route("**/api/songs", async (route) => {
    if (route.request().method() !== "POST" || failed) return route.continue();
    failed = true;
    await route.fulfill({ status: 500, contentType: "application/json", body: '{"error":{"code":"internal"}}' });
  });
}

test("the fake music service fails: the make page, the server-error message, notes and genre unchanged", async ({
  page,
}) => {
  const text = `[fake-music:fail] ${NOTES}`;
  await fillAndMake(page, "Rock", text);
  await expect(alert(page)).toContainText(MAKE_FAILED, { timeout: 20_000 });
  await expect(page.locator(".card.making")).toHaveCount(0);
  await expect(tryAgain(page)).toBeVisible();
  await expectKept(page, "Rock", text);
});

test("offline when pressing Make my song: the can't-reach message, notes and genre unchanged", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await notes(page).fill(NOTES);
  await tile(page, "Pop").click();
  await context.setOffline(true);
  await makeButton(page).click();
  await expect(alert(page)).toContainText(OFFLINE);
  await expect(alert(page)).not.toContainText(MAKE_FAILED);
  await expect(tryAgain(page)).toBeVisible();
  await expectKept(page, "Pop");
  await context.setOffline(false);
});

test("the connection drops mid-stream: the can't-reach message, notes and genre unchanged", async ({ page }) => {
  // The stream sends its first stage line, then the connection fails before the last line.
  await page.addInitScript(() => {
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (!url.includes("/api/songs")) return original(input, init);
      const encoder = new TextEncoder();
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode('{"stage":"reading"}\n'));
          setTimeout(() => controller.error(new TypeError("network error")), 300);
        },
      });
      return new Response(body, { status: 200, headers: { "content-type": "application/x-ndjson; charset=utf-8" } });
    };
  });
  await fillAndMake(page, "Metal");
  await expect(alert(page)).toContainText(OFFLINE, { timeout: 15_000 });
  await expect(page.locator(".card.making")).toHaveCount(0);
  await expect(tryAgain(page)).toBeVisible();
  await expectKept(page, "Metal");
});

test("Try again after a server error clears: the same notes and genre again, the progress screen, then the song page", async ({
  page,
}) => {
  const posts = recordPosts(page);
  await failFirstPost(page);
  await fillAndMake(page, "Christmas");
  await expect(alert(page)).toContainText(MAKE_FAILED);
  await expectKept(page, "Christmas");

  await tryAgain(page).click();
  await expect(page.locator(".card.making")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Making your Christmas song" })).toBeVisible();
  await expect(page).toHaveURL(SONG_URL, { timeout: 20_000 });
  await expect(page.locator(".page-head .chip")).toHaveText("Christmas");

  expect(posts).toHaveLength(2);
  expect(JSON.parse(posts[1])).toEqual({ notes: NOTES, genre: "christmas" });
  expect(posts[1]).toBe(posts[0]);
});

test("Try again once back online: the progress screen, then the song page", async ({ page, context }) => {
  const posts = recordPosts(page);
  await page.goto("/");
  await notes(page).fill(NOTES);
  await tile(page, "Country").click();
  await context.setOffline(true);
  await makeButton(page).click();
  await expect(alert(page)).toContainText(OFFLINE);

  await context.setOffline(false);
  await tryAgain(page).click();
  await expect(page.locator(".card.making")).toBeVisible();
  await expect(page).toHaveURL(SONG_URL, { timeout: 20_000 });
  await expect(page.locator(".page-head .chip")).toHaveText("Country");
  expect(posts.length).toBeGreaterThanOrEqual(1);
  expect(JSON.parse(posts.at(-1)!)).toEqual({ notes: NOTES, genre: "country" });
});

test("the message and Try again at this width, by keyboard: readable, focus on the message, 44 px target", async ({
  page,
}) => {
  const posts = recordPosts(page);
  await failFirstPost(page);
  await page.goto("/");
  await notes(page).focus();
  await page.keyboard.insertText(NOTES);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(radio(page, "Country")).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(makeButton(page)).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(alert(page)).toContainText(MAKE_FAILED);
  await expect(alert(page)).toBeFocused();

  // Nothing cut off: the message, its text and the button sit inside the viewport.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const vw = page.viewportSize()!.width;
  for (const loc of [alert(page), alert(page).locator(".alert-text"), tryAgain(page)]) {
    const box = (await loc.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(vw);
  }
  const button = (await tryAgain(page).boundingBox())!;
  expect(button.height).toBeGreaterThanOrEqual(44);
  expect(button.width).toBeGreaterThanOrEqual(44);

  // The message text meets WCAG AA against the alert's background.
  const ratio = await alert(page)
    .locator(".alert-text")
    .evaluate((el) => {
      const parse = (c: string) => {
        const m = c.match(/rgba?\(([^)]+)\)/);
        const [r, g, b, a = 1] = m![1].split(/[ ,/]+/).filter(Boolean).map(Number);
        return { r, g, b, a };
      };
      const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
        const f = (v: number) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      let bg = { r: 255, g: 255, b: 255, a: 1 };
      for (let e: Element | null = el; e; e = e.parentElement) {
        const c = parse(getComputedStyle(e).backgroundColor);
        if (c.a > 0) {
          bg = c;
          break;
        }
      }
      const [l1, l2] = [lum(parse(getComputedStyle(el).color)), lum(bg)].sort((a, b) => b - a);
      return (l1 + 0.05) / (l2 + 0.05);
    });
  expect(ratio).toBeGreaterThanOrEqual(4.5);

  // Tab reaches Try again; Enter sends the make again.
  await page.keyboard.press("Tab");
  await expect(tryAgain(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(SONG_URL, { timeout: 20_000 });
  expect(posts).toHaveLength(2);
});
