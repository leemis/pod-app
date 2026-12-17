import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// STR-3: the song page shows the lyrics under their part labels (REQ-5, REQ-12), as in
// docs/mockup.html#teammate-song. Runs at 1280 and 390. The fake text model reads a
// [fake-lyrics:...] marker at the start of the notes.

const NOTES = [
  "Q1 launch sync, Dec 14.",
  "The beta launch moves to Feb 3 so QA can finish the payments fixes.",
  "Priya owns the onboarding checklist and the first draft is due Friday.",
  "Support gets a shared inbox before launch day.",
  "Dark mode is cut from this release.",
  "Next sync is Tuesday at 10 AM.",
].join("\n");

const SONG_URL = /\/s\/[A-Za-z0-9]{10}$/;

async function makeByApi(request: APIRequestContext, baseURL: string, notes: string, genre: string): Promise<string> {
  const res = await request.post("/api/songs", { headers: { origin: baseURL }, data: { notes, genre } });
  expect(res.status()).toBe(201);
  return (await res.json()).code;
}

async function lyricLines(page: Page): Promise<string[]> {
  return page
    .locator(".lyrics .lyric-part p")
    .evaluateAll((els) => els.flatMap((el) => (el as HTMLElement).innerText.split("\n")).filter((l) => l.trim()));
}

test("making a Rock song shows the lyrics in labelled parts, at most 16 lines", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Your notes" }).fill(NOTES);
  await page.locator("label.genre", { hasText: "Rock" }).click();
  await page.getByRole("button", { name: "Make my song" }).click();
  await expect(page).toHaveURL(SONG_URL, { timeout: 15_000 });

  const card = page.locator(".card.lyrics");
  await expect(card).toBeVisible();
  await expect(card.getByRole("heading", { level: 3, name: "Lyrics" })).toBeVisible();

  const parts = card.locator(".lyric-part");
  const n = await parts.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    await expect(parts.nth(i).locator(".t-label")).not.toBeEmpty();
    await expect(parts.nth(i).locator("p")).not.toBeEmpty();
  }
  const lines = await lyricLines(page);
  expect(lines.length).toBeGreaterThan(0);
  expect(lines.length).toBeLessThanOrEqual(16);
});

test("exactly 16 lines all show", async ({ page, request, baseURL }) => {
  const code = await makeByApi(request, baseURL!, `[fake-lyrics:16] ${NOTES}`, "pop");
  await page.goto(`/s/${code}`);
  await expect(page.locator(".card.lyrics")).toBeVisible();
  expect(await lyricLines(page)).toHaveLength(16);
});

test("lyrics containing <script> text are shown as text, never run as HTML", async ({ page, request, baseURL }) => {
  const code = await makeByApi(request, baseURL!, `[fake-lyrics:script] ${NOTES}`, "rock");
  const dialogs: string[] = [];
  page.on("dialog", (d) => {
    dialogs.push(d.message());
    void d.dismiss();
  });
  await page.goto(`/s/${code}`);
  const card = page.locator(".card.lyrics");
  await expect(card).toContainText("<script>");
  expect(await card.locator("script").count()).toBe(0);
  expect(await page.evaluate(() => (window as unknown as { __lyricsRan?: boolean }).__lyricsRan)).toBeUndefined();
  expect(dialogs).toEqual([]);
});

test("the lyrics at this width: nothing cut off, AA contrast on labels and lines", async ({ page, request, baseURL }) => {
  const code = await makeByApi(request, baseURL!, NOTES, "metal");
  await page.goto(`/s/${code}`);
  await expect(page.locator(".card.lyrics")).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const vw = page.viewportSize()!.width;
  for (const sel of [".card.lyrics", ".lyric-part .t-label", ".lyric-part p"]) {
    const boxes = await page.locator(sel).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(vw);
    }
  }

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
    for (const sel of [".lyrics h3", ".lyric-part .t-label", ".lyric-part p"]) {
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
