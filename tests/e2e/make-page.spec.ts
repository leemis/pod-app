import { expect, test, type Page } from "@playwright/test";

// STR-1: the make page with the notes box and genre tiles (REQ-1, REQ-3, REQ-12).
// Runs at 1280 and 390 (playwright.config.ts).

const GENRE_NAMES = ["Country", "Pop", "Metal", "Rock", "Christmas", "Surprise Me"];

const notes = (page: Page) => page.getByRole("textbox", { name: "Your notes" });
const makeButton = (page: Page) => page.getByRole("button", { name: "Make my song" });
const counter = (page: Page) => page.locator(".counter");
const fieldErrors = (page: Page) => page.locator(".field-error");
const tile = (page: Page, name: string) => page.locator("label.genre", { hasText: name });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("shows the empty make page as in the mockup", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1, name: "Turn your notes into a song" })).toBeVisible();
  await expect(notes(page)).toBeVisible();
  await expect(notes(page)).toHaveValue("");
  await expect(page.getByText("Paste meeting notes, a doc, anything long and messy. At least 200 characters.")).toBeVisible();
  await expect(counter(page)).toHaveText("0 / 100,000");

  const group = page.getByRole("radiogroup", { name: "Pick a genre" });
  await expect(group).toBeVisible();
  const radios = group.getByRole("radio");
  await expect(radios).toHaveCount(6);
  for (const name of GENRE_NAMES) {
    const radio = group.getByRole("radio", { name, exact: true });
    await expect(radio).not.toBeChecked();
    await expect(tile(page, name).locator("svg.icon")).toHaveCount(1);
  }
  await expect(makeButton(page)).toBeEnabled();
  await expect(fieldErrors(page)).toHaveCount(0);
});

test("pasting 1,234 characters reads '1,234 / 100,000'", async ({ page }) => {
  await notes(page).fill("x".repeat(1234));
  await expect(counter(page)).toHaveText("1,234 / 100,000");
});

test("picking Pop by click, then Metal by arrow key, leaves only Metal picked with a focus ring", async ({ page }) => {
  await page.getByRole("radio", { name: "Pop", exact: true }).click();
  await expect(page.getByRole("radio", { name: "Pop", exact: true })).toBeChecked();

  await page.keyboard.press("ArrowRight");
  const metal = page.getByRole("radio", { name: "Metal", exact: true });
  await expect(metal).toBeChecked();
  await expect(metal).toBeFocused();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);

  const outline = await tile(page, "Metal").evaluate((el) => {
    const s = getComputedStyle(el);
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
  });
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThan(0);
});

test("an empty box shows the get-started error under the box", async ({ page }) => {
  await makeButton(page).click();
  const message = "Paste your notes or drop in a document to get started.";
  await expect(page.getByText(message)).toBeVisible();
  await expect(notes(page)).toHaveAttribute("aria-invalid", "true");
  await expect(notes(page)).toHaveAccessibleDescription(new RegExp(message.replace(/\./g, "\\.")));

  const boxBottom = (await notes(page).boundingBox())!.y;
  const errorTop = (await page.getByText(message).boundingBox())!.y;
  expect(errorTop).toBeGreaterThan(boxBottom);
});

test("84 characters shows the too-short error with the count", async ({ page }) => {
  await notes(page).fill("standup: ship the thing friday. jo out tues. coffee machine broken again lol".padEnd(84, "!"));
  await expect(counter(page)).toHaveText("84 / 100,000");
  await makeButton(page).click();
  await expect(
    page.getByText("Add a bit more — we need at least 200 characters to find the takeaways. You have 84."),
  ).toBeVisible();
});

test("100,001 characters shows the too-long error", async ({ page }) => {
  await notes(page).fill("y".repeat(100_001));
  await expect(counter(page)).toHaveText("100,001 / 100,000");
  await makeButton(page).click();
  await expect(
    page.getByText("That's 100,001 characters. The limit is 100,000 — trim it, or split it into two songs."),
  ).toBeVisible();
});

test("valid notes with no genre shows only the genre error", async ({ page }) => {
  await notes(page).fill("z".repeat(300));
  await makeButton(page).click();
  await expect(page.getByText("Pick a genre for your song.")).toBeVisible();
  await expect(fieldErrors(page)).toHaveCount(1);
  await expect(notes(page)).not.toHaveAttribute("aria-invalid", "true");
});

test("exactly 200 and exactly 100,000 characters give no length error", async ({ page }) => {
  await tile(page, "Rock").click();
  for (const n of [200, 100_000]) {
    await notes(page).fill("a".repeat(n));
    await makeButton(page).click();
    await expect(fieldErrors(page)).toHaveCount(0);
  }
});

test("250 characters of symbols, line breaks and odd spacing are accepted", async ({ page }) => {
  const messy = "#$%^&*()  \n\n\t  ~~ -- !!! ??? <> {} [] |\\ ''\"\" ;: ,. @@ \n   ".repeat(10).slice(0, 250);
  await notes(page).fill(messy);
  await expect(counter(page)).toHaveText("250 / 100,000");
  await tile(page, "Christmas").click();
  await makeButton(page).click();
  await expect(fieldErrors(page)).toHaveCount(0);
});

test("a field error clears once the field is fixed", async ({ page }) => {
  await makeButton(page).click();
  await expect(fieldErrors(page)).toHaveCount(2);
  await notes(page).fill("a".repeat(200));
  await tile(page, "Country").click();
  await expect(fieldErrors(page)).toHaveCount(0);
});

test("every control works by keyboard", async ({ page }) => {
  const focused: string[] = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    focused.push(
      await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el) return "";
        return `${el.tagName.toLowerCase()}:${el.getAttribute("type") ?? ""}:${el.textContent?.trim() ?? ""}`;
      }),
    );
  }
  // Brand link, notes box, one tab stop for the genre group, the make button.
  expect(focused.some((f) => f.startsWith("a:") && f.includes("Notes to Song"))).toBe(true);
  expect(focused.some((f) => f.startsWith("textarea:"))).toBe(true);
  expect(focused.filter((f) => f.startsWith("input:radio")).length).toBe(1);
  expect(focused.some((f) => f.startsWith("button:") && f.includes("Make my song"))).toBe(true);

  // Pick a genre and submit, all by keyboard.
  await notes(page).focus();
  await page.keyboard.type("k".repeat(210));
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.getByRole("radio", { name: "Country", exact: true })).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(makeButton(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(fieldErrors(page)).toHaveCount(0);
});

test("nothing is cut off, targets are at least 44 px and text meets AA contrast", async ({ page }) => {
  // Show the error state too, so its text is checked.
  await notes(page).fill("short");
  await makeButton(page).click();
  await expect(fieldErrors(page)).toHaveCount(2);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const vw = page.viewportSize()!.width;
  for (const name of GENRE_NAMES) {
    const box = (await tile(page, name).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(vw);
  }
  for (const loc of [makeButton(page), notes(page)]) {
    const box = (await loc.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(vw);
  }

  // Pick a tile so the picked colours are checked as well.
  await tile(page, "Pop").click();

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
    const selectors = [
      "h1",
      ".page-head p",
      ".field-label",
      ".field-hint",
      ".counter",
      ".field-error",
      "label.genre",
      ".btn-make",
      ".brand",
    ];
    const out: string[] = [];
    for (const sel of selectors) {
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
