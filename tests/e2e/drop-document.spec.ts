import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";

// STR-8: drop or choose a .txt or .md document on the make page (REQ-2, REQ-1, REQ-11 AC3, REQ-12,
// REQ-13 AC1). docs/mockup.html#maker-make-file, #maker-make-reading and #maker-file-error.
// Runs at 1280 and 390 (playwright.config.ts).

// Playwright runs from the project root (playwright.config.ts).
const fixturePath = (name: string) => resolve("tests/fixtures", name);
const fixtureText = (name: string) => readFileSync(fixturePath(name), "utf8").replace(/\r\n?/g, "\n");
const fixtureBase64 = (name: string) => readFileSync(fixturePath(name)).toString("base64");

const MB = 1024 * 1024;
const TYPE_PNG = "We can't read .png files. Use a .txt, .md, .docx or .pdf file.";
const TOO_BIG = "That file is over 10 MB. Try a smaller file, or paste the text instead.";
const NO_TEXT = "We couldn't find any text in that file. If it's a scan, paste the text instead.";
const TOO_SHORT_150 = "Add a bit more — we need at least 200 characters to find the takeaways. You have 150.";
const MAKE_FAILED = "We couldn't make your song this time. Your notes are still here — try again.";
const TYPED = "Notes typed before the drop. They stay when a file can't be read.";

const notes = (page: Page) => page.getByRole("textbox", { name: "Your notes" });
const counter = (page: Page) => page.locator(".counter");
const dropArea = (page: Page) => page.locator(".drop");
const chooseFile = (page: Page) => page.getByRole("button", { name: "Choose file" });
const removeButton = (page: Page) => dropArea(page).getByRole("button", { name: "Remove" });
const fileError = (page: Page) => page.locator('.field-error[role="alert"]');
const makeButton = (page: Page) => page.getByRole("button", { name: "Make my song" });
const tile = (page: Page, name: string) => page.locator("label.genre", { hasText: name });

type DropFile = { name: string; base64?: string; size?: number; fill?: number };

/** Drops files on the drop area as a browser does: dragenter, dragover, then drop. */
async function dropFiles(page: Page, files: DropFile[]) {
  const dataTransfer = await page.evaluateHandle((list: DropFile[]) => {
    const dt = new DataTransfer();
    for (const f of list) {
      const bytes = f.base64
        ? Uint8Array.from(atob(f.base64), (c) => c.charCodeAt(0))
        : new Uint8Array(f.size ?? 0).fill(f.fill ?? 97);
      dt.items.add(new File([bytes], f.name));
    }
    return dt;
  }, files);
  for (const type of ["dragenter", "dragover", "drop"]) await dropArea(page).dispatchEvent(type, { dataTransfer });
}

const dropFixture = (page: Page, name: string) => dropFiles(page, [{ name, base64: fixtureBase64(name) }]);

async function chooseFixture(page: Page, name: string) {
  const chooser = page.waitForEvent("filechooser");
  await chooseFile(page).click();
  await (await chooser).setFiles(fixturePath(name));
}

/** The drop area shows the file's name and Remove; the text box holds its text; the counter counts it. */
async function expectFileAdded(page: Page, name: string, text: string) {
  await expect(dropArea(page)).toContainText(name);
  await expect(removeButton(page)).toBeVisible();
  await expect(notes(page)).toHaveValue(text);
  await expect(counter(page)).toHaveText(`${Array.from(text).length.toLocaleString("en-US")} / 100,000`);
}

/** A file that can't be read: its message, the text box as it was, no file name. */
async function expectRefused(page: Page, message: string) {
  await expect(fileError(page)).toHaveText(message);
  await expect(notes(page)).toHaveValue(TYPED);
  await expect(removeButton(page)).toHaveCount(0);
  await expect(dropArea(page)).toContainText("Drop a document");
}

test.beforeEach(async ({ page }) => {
  // Turns on Playwright's file-chooser interception before any press, so a picker opened by a key
  // press right after waitForEvent is never missed.
  page.on("filechooser", () => {});
  await page.goto("/");
  await expect(dropArea(page)).toContainText("Drop a document");
});

test("the drop area is shown as in the mockup", async ({ page }) => {
  await expect(dropArea(page)).toContainText(".txt, .md, .docx or .pdf, up to 10 MB");
  await expect(chooseFile(page)).toBeVisible();
});

test("drop a 3 KB .md file: its text in the box, its name and Remove shown, the counter updated", async ({ page }) => {
  await notes(page).fill(TYPED);
  await dropFixture(page, "notes-3kb.md");
  await expectFileAdded(page, "notes-3kb.md", fixtureText("notes-3kb.md"));
  await expect(dropArea(page)).toContainText("3 KB");
});

test("Choose file with the same file: the same result as dropping", async ({ page }) => {
  await notes(page).fill(TYPED);
  await chooseFixture(page, "notes-3kb.md");
  await expectFileAdded(page, "notes-3kb.md", fixtureText("notes-3kb.md"));
});

test("Remove clears the file name and the text box", async ({ page }) => {
  await dropFixture(page, "notes-3kb.md");
  await expect(removeButton(page)).toBeVisible();
  await removeButton(page).click();
  await expect(dropArea(page)).not.toContainText("notes-3kb.md");
  await expect(dropArea(page)).toContainText("Drop a document");
  await expect(notes(page)).toHaveValue("");
  await expect(counter(page)).toHaveText("0 / 100,000");
  // Focus lands on Choose file, so a keyboard user is not dropped to the top of the page.
  await expect(chooseFile(page)).toBeFocused();
});

test("drop a .png: the .png message, the text box unchanged", async ({ page }) => {
  await notes(page).fill(TYPED);
  await dropFixture(page, "picture.png");
  await expectRefused(page, TYPE_PNG);
});

test("drop an 11 MB .txt: the 10 MB message, the text box unchanged", async ({ page }) => {
  await notes(page).fill(TYPED);
  await dropFiles(page, [{ name: "huge.txt", size: 11 * MB }]);
  await expectRefused(page, TOO_BIG);
});

test("drop an empty .txt: the no-text message, the text box unchanged", async ({ page }) => {
  await notes(page).fill(TYPED);
  await dropFiles(page, [{ name: "empty.txt", size: 0 }]);
  await expectRefused(page, NO_TEXT);
});

test("drop a whitespace-only .txt: the no-text message, the text box unchanged", async ({ page }) => {
  await notes(page).fill(TYPED);
  await dropFixture(page, "blank.txt");
  await expectRefused(page, NO_TEXT);
});

test("a refused file keeps an earlier file's name and text", async ({ page }) => {
  await dropFixture(page, "notes-3kb.md");
  await expect(removeButton(page)).toBeVisible();
  await dropFixture(page, "picture.png");
  await expect(fileError(page)).toHaveText(TYPE_PNG);
  await expectFileAdded(page, "notes-3kb.md", fixtureText("notes-3kb.md"));
});

test("a good file after a refused one clears the message", async ({ page }) => {
  await dropFixture(page, "picture.png");
  await expect(fileError(page)).toHaveText(TYPE_PNG);
  await dropFixture(page, "notes-3kb.md");
  await expectFileAdded(page, "notes-3kb.md", fixtureText("notes-3kb.md"));
  await expect(fileError(page)).toHaveCount(0);
});

test("a .txt of 150 characters, then Make my song: the REQ-1 AC3 message with 'You have 150.'", async ({ page }) => {
  await dropFixture(page, "notes-150.txt");
  await expectFileAdded(page, "notes-150.txt", fixtureText("notes-150.txt"));
  await tile(page, "Pop").click();
  await makeButton(page).click();
  await expect(page.locator(".field-error").filter({ hasText: "Add a bit more" })).toHaveText(TOO_SHORT_150);
  await expect(page).toHaveURL(/\/$/);
});

test("a file exactly 10 MB is accepted", async ({ page }) => {
  await notes(page).fill(TYPED);
  await dropFiles(page, [{ name: "ten.txt", size: 10 * MB }]);
  await expect(removeButton(page)).toBeVisible({ timeout: 30_000 });
  await expect(dropArea(page)).toContainText("ten.txt");
  await expect(fileError(page)).toHaveCount(0);
  expect(await notes(page).evaluate((el: HTMLTextAreaElement) => el.value.length)).toBe(10 * MB);
  await expect(counter(page)).toHaveText("10,485,760 / 100,000");
});

test("while a file is read: 'Reading {name}…' and Make my song disabled", async ({ page }) => {
  // Hold every file read until the test lets it go.
  await page.addInitScript(() => {
    const w = window as unknown as { releaseRead: () => void };
    const gate = new Promise<void>((resolve) => (w.releaseRead = resolve));
    const stream = Blob.prototype.stream;
    Blob.prototype.stream = function (this: Blob) {
      const reader = stream.call(this).getReader();
      return new ReadableStream<Uint8Array<ArrayBuffer>>({
        async pull(controller) {
          await gate;
          const chunk = await reader.read();
          if (chunk.done) controller.close();
          else controller.enqueue(chunk.value);
        },
      });
    };
  });
  await page.goto("/");
  await dropFixture(page, "notes-3kb.md");
  await expect(dropArea(page)).toContainText("Reading notes-3kb.md…");
  await expect(makeButton(page)).toBeDisabled();
  await expect(chooseFile(page)).toHaveCount(0);
  await page.evaluate(() => (window as unknown as { releaseRead: () => void }).releaseRead());
  await expectFileAdded(page, "notes-3kb.md", fixtureText("notes-3kb.md"));
  await expect(makeButton(page)).toBeEnabled();
});

test("a server error after making from a file: the file name and text still shown (REQ-11 AC3)", async ({ page }) => {
  await page.route("**/api/songs", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 500, contentType: "application/json", body: '{"error":{"code":"internal"}}' })
      : route.continue(),
  );
  await dropFixture(page, "notes-3kb.md");
  await expect(removeButton(page)).toBeVisible();
  await tile(page, "Rock").click();
  await makeButton(page).click();
  await expect(page.locator('.alert[role="alert"]')).toContainText(MAKE_FAILED);
  await expectFileAdded(page, "notes-3kb.md", fixtureText("notes-3kb.md"));
  await expect(page.getByRole("radio", { name: "Rock", exact: true })).toBeChecked();
});

test("making from a file sends only the notes text and genre: no multipart, no file upload (REQ-13 AC1)", async ({
  page,
}) => {
  const sent: { url: string; method: string; type: string; body: string }[] = [];
  page.on("request", (req) => {
    const body = req.postData();
    if (req.method() !== "GET" || body)
      sent.push({ url: req.url(), method: req.method(), type: req.headers()["content-type"] ?? "", body: body ?? "" });
  });
  await chooseFixture(page, "notes-3kb.md");
  await expect(removeButton(page)).toBeVisible();
  // Reading the file sends nothing.
  expect(sent).toEqual([]);
  await tile(page, "Country").click();
  await makeButton(page).click();
  await expect(page).toHaveURL(/\/s\/[A-Za-z0-9]{10}$/, { timeout: 30_000 });

  expect(sent.length).toBeGreaterThan(0);
  for (const req of sent) {
    expect(req.type).not.toContain("multipart");
    expect(req.body).not.toContain("notes-3kb.md");
  }
  const posts = sent.filter((r) => r.method === "POST" && new URL(r.url).pathname === "/api/songs");
  expect(posts).toHaveLength(1);
  expect(posts[0].type).toBe("application/json");
  const body = JSON.parse(posts[0].body);
  expect(Object.keys(body).sort()).toEqual(["genre", "notes"]);
  expect(body).toEqual({ notes: fixtureText("notes-3kb.md"), genre: "country" });
});

test("the drop area by keyboard and touch: Choose file reachable and 44 px", async ({ page }, testInfo) => {
  // Keyboard: Choose file is the tab stop just before the notes, and Enter opens the file picker.
  await notes(page).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(chooseFile(page)).toBeFocused();
  const byKey = page.waitForEvent("filechooser");
  await page.keyboard.press("Enter");
  await (await byKey).setFiles(fixturePath("notes-3kb.md"));
  await expect(removeButton(page)).toBeVisible();

  // Remove is reachable and 44 px too.
  const removeBox = await removeButton(page).boundingBox();
  expect(removeBox && removeBox.height >= 44 && removeBox.width >= 44).toBe(true);
  await removeButton(page).focus();
  await page.keyboard.press("Enter");
  await expect(notes(page)).toHaveValue("");

  const box = await chooseFile(page).boundingBox();
  expect(box && box.height >= 44 && box.width >= 44).toBe(true);
  // Nothing in the drop area is cut off.
  const area = await dropArea(page).boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  expect(area && area.x >= 0 && area.x + area.width <= width).toBe(true);

  if (testInfo.project.use.hasTouch) {
    const byTap = page.waitForEvent("filechooser");
    await chooseFile(page).tap();
    await (await byTap).setFiles(fixturePath("notes-3kb.md"));
    await expect(removeButton(page)).toBeVisible();
  }
});

test("a long file name wraps inside the drop area at every width", async ({ page }) => {
  const name = "Q1 Launch Sync — Full Meeting Notes and Action Items (Marcus O'Donnell-Whitfield).md";
  await dropFiles(page, [{ name, base64: fixtureBase64("notes-3kb.md") }]);
  await expect(dropArea(page)).toContainText(name);
  const width = page.viewportSize()?.width ?? 0;
  const area = await dropArea(page).boundingBox();
  expect(area && area.x + area.width <= width).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
