import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { formatMadeAt } from "../../lib/shared/format-time";

// STR-2: making a song's takeaways and opening its song page (REQ-3, REQ-4, REQ-8, REQ-11, REQ-12, REQ-13).
// Runs at 1280 and 390 (playwright.config.ts). The fake text model reads [fake-takeaways:N] markers in the notes.

const NOTES = [
  "Q1 launch sync, Dec 14.",
  "The beta launch moves to Feb 3 so QA can finish the payments fixes.",
  "Priya owns the onboarding checklist and the first draft is due Friday.",
  "Support gets a shared inbox before launch day.",
  "Dark mode is cut from this release.",
  "Next sync is Tuesday at 10 AM.",
].join("\n");

const NO_TAKEAWAYS_NOTES = `[fake-takeaways:2] ${"Friday catch-up, no agenda, nobody decided anything at all. ".repeat(4)}`;
const NO_TAKEAWAYS_MESSAGE =
  "We couldn't find clear takeaways in this text. Try notes with a few decisions or action items.";
const NAMED = /^(Country|Pop|Metal|Rock|Christmas)$/;

const notes = (page: Page) => page.getByRole("textbox", { name: "Your notes" });
const makeButton = (page: Page) => page.getByRole("button", { name: "Make my song" });
const tile = (page: Page, name: string) => page.locator("label.genre", { hasText: name });
const SONG_URL = /\/s\/[A-Za-z0-9]{10}$/;

async function makeByApi(request: APIRequestContext, baseURL: string, genre: string): Promise<string> {
  const res = await request.post("/api/songs", {
    headers: { origin: baseURL },
    data: { notes: NOTES, genre },
  });
  expect(res.status()).toBe(201);
  return (await res.json()).code;
}

test.describe("in Tokyo time", () => {
  test.use({ timezoneId: "Asia/Tokyo" });

  test("valid notes and Country open the song page with the genre, time made and numbered takeaways", async ({
    page,
  }) => {
    await page.goto("/");
    await notes(page).fill(NOTES);
    await tile(page, "Country").click();
    await makeButton(page).click();

    await expect(page).toHaveURL(SONG_URL, { timeout: 15_000 });
    await expect(page.locator(".page-head .chip")).toHaveText("Country");

    const made = page.locator(".page-head time");
    const iso = await made.getAttribute("datetime");
    expect(iso).not.toBeNull();
    await expect(made).toHaveText(formatMadeAt(new Date(iso!), "Asia/Tokyo"));
    await expect(made).toHaveText(/^[A-Z][a-z]{2} \d{1,2}, \d{4} at \d{1,2}:\d{2} (AM|PM)$/);

    const items = page.locator("ol.list > li.list-item");
    const n = await items.count();
    expect(n).toBeGreaterThanOrEqual(3);
    expect(n).toBeLessThanOrEqual(5);
    for (let i = 0; i < n; i++) {
      await expect(items.nth(i).locator(".takeaway-num")).toHaveText(String(i + 1));
      await expect(items.nth(i).locator(".list-item-body")).not.toBeEmpty();
    }
    await expect(page.getByText("The beta launch moves to Feb 3 so QA can finish the payments fixes.")).toBeVisible();

    const makeYourOwn = page.getByRole("link", { name: "Make your own" });
    await expect(makeYourOwn).toBeVisible();
    await makeYourOwn.click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test("Surprise Me shows 'Surprise Me: {genre}' with one of the five", async ({ page }) => {
  await page.goto("/");
  await notes(page).fill(NOTES);
  await tile(page, "Surprise Me").click();
  await makeButton(page).click();
  await expect(page).toHaveURL(SONG_URL, { timeout: 15_000 });
  const label = (await page.locator(".page-head .chip").textContent()) ?? "";
  expect(label.startsWith("Surprise Me: ")).toBe(true);
  expect(label.slice("Surprise Me: ".length)).toMatch(NAMED);
});

test("fewer than 3 takeaways keeps the maker on the make page with the message, notes and genre", async ({ page }) => {
  await page.goto("/");
  await notes(page).fill(NO_TAKEAWAYS_NOTES);
  await tile(page, "Rock").click();
  await makeButton(page).click();

  await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toHaveText(NO_TAKEAWAYS_MESSAGE);
  await expect(page).toHaveURL(/\/$/);
  await expect(notes(page)).toHaveValue(NO_TAKEAWAYS_NOTES);
  await expect(page.getByRole("radio", { name: "Rock", exact: true })).toBeChecked();
  await expect(makeButton(page)).toBeEnabled();
});

test("one press makes one song: the button is disabled while the request runs", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/songs", async (route) => {
    requests += 1;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto("/");
  await notes(page).fill(NOTES);
  await tile(page, "Pop").click();
  await makeButton(page).click();
  await expect(makeButton(page)).toBeDisabled();
  await makeButton(page).click({ force: true }).catch(() => {});
  await notes(page).press("Control+Enter").catch(() => {});
  await page.locator("form").evaluate((form: HTMLFormElement) => form.requestSubmit());
  await expect(page).toHaveURL(SONG_URL, { timeout: 15_000 });
  expect(requests).toBe(1);
});

test("a link that does not exist shows the not-found page with Make your own and a 404", async ({ page }) => {
  const res = await page.goto("/s/doesnotexist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "We can't find this song" })).toBeVisible();
  await expect(page.getByText("The link may be mistyped, or the song is no longer available.")).toBeVisible();
  const link = page.getByRole("link", { name: "Make your own" });
  await expect(link).toHaveAttribute("href", "/");
});

test("a well-formed code that does not exist is also a 404", async ({ page }) => {
  const res = await page.goto("/s/zzzzzzzzz9");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "We can't find this song" })).toBeVisible();
});

test("the song page has a noindex robots tag and is not cached", async ({ page, request, baseURL }) => {
  const code = await makeByApi(request, baseURL!, "christmas");
  const res = await page.goto(`/s/${code}`);
  expect(res?.status()).toBe(200);
  expect(res?.headers()["cache-control"] ?? "").toMatch(/no-store/);
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("the song page at this width: nothing cut off, keyboard reachable, 44 px targets, AA contrast", async ({
  page,
  request,
  baseURL,
}) => {
  const code = await makeByApi(request, baseURL!, "metal");
  await page.goto(`/s/${code}`);
  await expect(page.locator("ol.list > li.list-item").first()).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const vw = page.viewportSize()!.width;
  for (const sel of [".page-head .chip", ".page-head time", "h1", "ol.list > li.list-item"]) {
    const boxes = await page.locator(sel).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(vw);
    }
  }

  const makeYourOwn = page.getByRole("link", { name: "Make your own" });
  const box = (await makeYourOwn.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);

  let reached = false;
  for (let i = 0; i < 6 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await makeYourOwn.evaluate((el) => el === document.activeElement);
  }
  expect(reached).toBe(true);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/$/);

  await page.goto(`/s/${code}`);
  await expect(page.locator("ol.list > li.list-item").first()).toBeVisible();
  const failures = await page.evaluate(() => {
    const parse = (c: string) => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return { r, g, b, a };
    };
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const background = (el: Element | null) => {
      for (let e = el; e; e = e.parentElement) {
        const c = parse(getComputedStyle(e).backgroundColor);
        if (c && c.a > 0) return c;
      }
      return { r: 255, g: 255, b: 255, a: 1 };
    };
    const out: string[] = [];
    for (const sel of ["h1", "h3", ".chip", "time", ".takeaway-num", ".list-item-body", ".btn-ghost", ".brand"]) {
      for (const el of Array.from(document.querySelectorAll(sel))) {
        const fg = parse(getComputedStyle(el).color)!;
        const bg = background(el);
        const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a);
        const ratio = (l1 + 0.05) / (l2 + 0.05);
        if (ratio < 4.5) out.push(`${sel} ${ratio.toFixed(2)}`);
      }
    }
    return out;
  });
  expect(failures).toEqual([]);
});

test("the not-found page at this width: nothing cut off and Make your own is a 44 px target", async ({ page }) => {
  await page.goto("/s/doesnotexist");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const box = (await page.getByRole("link", { name: "Make your own" }).boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});
