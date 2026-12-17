import { expect, test, type Page } from "@playwright/test";

// STR-5: the progress screen while the song is made (REQ-7, REQ-12), docs/mockup.html#maker-making.
// Runs at 1280 and 390 (playwright.config.ts). The fakes answer at once, so a script wraps the
// browser's fetch: it keeps the lines of the /api/songs stream and hands them to the page one at a
// time when the test calls release(). Every line the page received is kept in window.__lines.

const NOTES = [
  "Christmas party planning, Dec 1.",
  "The party moves to the 19th so the warehouse team can come.",
  "Sam books the room and the caterer by Friday.",
  "Everyone brings one wrapped gift under twenty dollars.",
  "The playlist is Jo's job this year.",
  "Next check-in is Monday at noon.",
].join("\n");

const LABELS = ["Reading your notes", "Finding the takeaways", "Writing the lyrics", "Recording the song"];
const SONG_URL = /\/s\/[A-Za-z0-9]{10}$/;

declare global {
  interface Window {
    __release?: (() => void) | null;
    __lines: string[];
    __held: boolean;
  }
}

function wrapFetch(held: boolean) {
  window.__lines = [];
  window.__held = held;
  const original = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const res = await original(input, init);
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (!url.includes("/api/songs") || !(res.headers.get("content-type") ?? "").includes("ndjson")) return res;
    const lines = (await res.text()).split("\n").filter(Boolean);
    let i = 0;
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        if (i >= lines.length) {
          controller.close();
          return;
        }
        if (window.__held) await new Promise<void>((resolve) => (window.__release = resolve));
        window.__lines.push(lines[i]);
        controller.enqueue(encoder.encode(`${lines[i++]}\n`));
      },
    });
    return new Response(body, { status: res.status, headers: res.headers });
  };
}

async function release(page: Page) {
  await page.waitForFunction(() => typeof window.__release === "function");
  await page.evaluate(() => {
    const resolve = window.__release!;
    window.__release = null;
    resolve();
  });
}

const notes = (page: Page) => page.getByRole("textbox", { name: "Your notes" });
const makeButton = (page: Page) => page.getByRole("button", { name: "Make my song" });
const tile = (page: Page, name: string) => page.locator("label.genre", { hasText: name });
const screen = (page: Page) => page.locator(".card.making");
const stage = (page: Page, i: number) => screen(page).locator("ul.stages > li.list-item").nth(i);

async function startMaking(page: Page, genre: string, text = NOTES) {
  await page.goto("/");
  await notes(page).fill(text);
  await tile(page, genre).click();
  await makeButton(page).click();
}

/** Stages before `now` are checked, `now` is highlighted, the rest wait. now = 4: all checked. */
async function expectStages(page: Page, now: number) {
  await expect(screen(page).locator("ul.stages > li.list-item")).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    const item = stage(page, i);
    if (i < now) {
      await expect(item.locator("svg.stage-done")).toHaveCount(1);
      await expect(item.locator(".list-item-body")).toHaveText(LABELS[i]);
    } else if (i === now) {
      await expect(item.locator("svg.stage-now")).toHaveCount(1);
      await expect(item.locator(".list-item-body.list-item-title")).toHaveText(`${LABELS[i]}…`);
    } else {
      await expect(item).toHaveClass(/\bstage-wait\b/);
      await expect(item.locator(".list-item-body")).toHaveText(LABELS[i]);
    }
  }
  await expect(screen(page).locator(".segments > span.is-done")).toHaveCount(Math.min(now, 4));
  await expect(screen(page).locator(".segments > span.is-now")).toHaveCount(now < 4 ? 1 : 0);
}

test("a Christmas song: four stages appear in order, each checked as it finishes, then the song page opens", async ({
  page,
}) => {
  await page.addInitScript(wrapFetch, true);
  await startMaking(page, "Christmas");

  for (let now = 0; now < 4; now++) {
    await release(page);
    await expect(screen(page)).toBeVisible();
    await expect(screen(page).getByRole("heading", { level: 1 })).toHaveText("Making your Christmas song");
    await expect(screen(page).getByText("Stay on this page — your song opens here when it's ready.")).toBeVisible();
    await expectStages(page, now);
    // The form is gone while the song is made, so it cannot be sent again.
    await expect(makeButton(page)).toHaveCount(0);
  }

  await release(page);
  await expect(page).toHaveURL(SONG_URL);
  await expect(page.locator(".page-head .chip")).toHaveText("Christmas");
});

test("an error line closes the progress screen, opens no song page, and its code reaches the browser", async ({
  page,
}) => {
  await page.addInitScript(wrapFetch, false);
  const text = `[fake-music:fail] ${NOTES}`;
  await startMaking(page, "Rock", text);

  await expect.poll(() => page.evaluate(() => window.__lines.at(-1) ?? "")).toBe('{"error":{"code":"music_failed"}}');
  await expect(screen(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  await expect(notes(page)).toHaveValue(text);
  await expect(page.getByRole("radio", { name: "Rock", exact: true })).toBeChecked();
  await expect(makeButton(page)).toBeEnabled();
  const lines = await page.evaluate(() => window.__lines);
  expect(lines.some((l) => l.includes('"code":"') && !l.includes("error"))).toBe(false);
});

test("the progress screen shows while held, then an error line closes it", async ({ page }) => {
  await page.addInitScript(wrapFetch, true);
  await startMaking(page, "Pop", `[fake-music:fail] ${NOTES}`);
  for (let now = 0; now < 4; now++) {
    await release(page);
    await expectStages(page, now);
  }
  await release(page);
  await expect(screen(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);
  await expect(makeButton(page)).toBeEnabled();
});

for (const how of ["double click", "Enter twice"] as const) {
  test(`${how} on Make my song sends exactly one request and makes one song`, async ({ page }) => {
    const posts: string[] = [];
    page.on("request", (req) => {
      if (req.method() === "POST" && new URL(req.url()).pathname === "/api/songs") posts.push(req.url());
    });
    // The song page opens without a page load, so the lines the page read are still in window.__lines.
    await page.addInitScript(wrapFetch, false);
    await page.goto("/");
    await notes(page).fill(NOTES);
    await tile(page, "Country").click();
    if (how === "double click") {
      await makeButton(page).dblclick();
    } else {
      await makeButton(page).focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("Enter");
    }
    await expect(page).toHaveURL(SONG_URL, { timeout: 15_000 });
    await page.waitForTimeout(500);
    expect(posts).toHaveLength(1);
    const lines = await page.evaluate(() => window.__lines);
    const codes = lines.flatMap((l) => [...l.matchAll(/^\{"code":"([A-Za-z0-9]{10})"\}$/g)].map((m) => m[1]));
    expect(codes).toHaveLength(1);
    expect(page.url()).toContain(`/s/${codes[0]}`);
  });
}

test("the progress screen at this width and by screen reader: readable, current stage announced", async ({ page }) => {
  await page.addInitScript(wrapFetch, true);
  await startMaking(page, "Country");
  for (let i = 0; i < 3; i++) await release(page);
  await expectStages(page, 2);

  // Focus moves to the progress screen's heading, so a screen reader lands on it.
  await expect(screen(page).getByRole("heading", { level: 1, name: "Making your Country song" })).toBeFocused();
  // The current stage is announced through a status region; each stage says where it is.
  await expect(screen(page).getByRole("status")).toHaveText("Writing the lyrics…");
  await expect(stage(page, 0)).toContainText("Done");
  await expect(stage(page, 2)).toContainText("In progress");
  await expect(stage(page, 3)).toContainText("Waiting");
  // The stage icons and the segments are decoration.
  for (const el of await screen(page).locator("svg").all()) await expect(el).toHaveAttribute("aria-hidden", "true");
  await expect(screen(page).locator(".segments")).toHaveAttribute("aria-hidden", "true");

  await release(page);
  await expect(screen(page).getByRole("status")).toHaveText("Recording the song…");

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const vw = page.viewportSize()!.width;
  for (const loc of [screen(page), ...(await screen(page).locator("li.list-item, h1, p.t-muted").all())]) {
    const box = (await loc.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(vw);
  }
  // The make page's own heading gives way to the progress screen's.
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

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
    for (const sel of [".making h1", ".making p.t-muted", ".making .list-item-body"]) {
      for (const el of Array.from(document.querySelectorAll(sel))) {
        const fg = parse(getComputedStyle(el).color)!;
        const [l1, l2] = [lum(fg), lum(background(el))].sort((a, b) => b - a);
        const ratio = (l1 + 0.05) / (l2 + 0.05);
        if (ratio < 4.5) out.push(`${sel} ${ratio.toFixed(2)}`);
      }
    }
    return out;
  });
  expect(failures).toEqual([]);
});
