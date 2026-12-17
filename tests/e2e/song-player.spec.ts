import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// STR-4: the audio player on the song page (REQ-8 AC4, REQ-11 AC5, REQ-12 AC2), as in
// docs/mockup.html#teammate-song and #teammate-audio-failed. Runs at 1280 and 390. The fake music
// service returns tests/fixtures/song.mp3 (62 seconds).

const NOTES = [
  "Q1 launch sync, Dec 14.",
  "The beta launch moves to Feb 3 so QA can finish the payments fixes.",
  "Priya owns the onboarding checklist and the first draft is due Friday.",
  "Support gets a shared inbox before launch day.",
  "Dark mode is cut from this release.",
  "Next sync is Tuesday at 10 AM.",
].join("\n");

const SONG_URL = /\/s\/[A-Za-z0-9]{10}$/;
const CLOCK = /^\d+:\d{2}$/;
const AUDIO_ROUTE = "**/api/dev/audio/**";

async function makeByApi(request: APIRequestContext, baseURL: string, genre = "pop"): Promise<string> {
  const res = await request.post("/api/songs", { headers: { origin: baseURL }, data: { notes: NOTES, genre } });
  expect(res.status()).toBe(201);
  return (await res.json()).code;
}

const player = (page: Page) => page.locator(".card.player");
const seek = (page: Page) => page.getByRole("slider", { name: "Seek" });
const currentTime = (page: Page) => page.locator("audio").evaluate((a) => (a as HTMLAudioElement).currentTime);
const paused = (page: Page) => page.locator("audio").evaluate((a) => (a as HTMLAudioElement).paused);

async function times(page: Page): Promise<string[]> {
  return player(page).locator(".times span").allInnerTexts();
}

test("making a Pop song: the page plays the fixture MP3, shows m:ss / m:ss, and seeking moves playback", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Your notes" }).fill(NOTES);
  await page.locator("label.genre", { hasText: "Pop" }).click();
  await page.getByRole("button", { name: "Make my song" }).click();
  await expect(page).toHaveURL(SONG_URL, { timeout: 15_000 });

  await expect(player(page)).toBeVisible();
  await expect(seek(page)).toBeVisible();
  await expect.poll(() => times(page)).toEqual(["0:00", "1:02"]);
  await expect(player(page)).toContainText("Pop");

  await player(page).getByRole("button", { name: "Play" }).click();
  await expect(player(page).getByRole("button", { name: "Pause" })).toBeVisible();
  await expect.poll(() => currentTime(page), { timeout: 10_000 }).toBeGreaterThan(0.5);
  const [elapsed, total] = await times(page);
  expect(elapsed).toMatch(CLOCK);
  expect(total).toBe("1:02");

  // Clicking the middle of the seek bar moves playback to about half way.
  const box = (await seek(page).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect.poll(() => currentTime(page)).toBeGreaterThan(25);
  expect(await currentTime(page)).toBeLessThan(40);
  await expect.poll(async () => (await times(page))[0]).toMatch(/^0:(2[5-9]|3\d)$/);

  await player(page).getByRole("button", { name: "Pause" }).click();
  await expect(player(page).getByRole("button", { name: "Play" })).toBeVisible();
  expect(await paused(page)).toBe(true);
});

test("audio address returns 404: 'The song didn't load.' with Try again; takeaways and lyrics still show", async ({
  page,
  request,
  baseURL,
}) => {
  const code = await makeByApi(request, baseURL!);
  await page.route(AUDIO_ROUTE, (route) => route.fulfill({ status: 404, body: "" }));
  await page.goto(`/s/${code}`);

  const alert = player(page).getByRole("alert");
  await expect(alert).toContainText("The song didn't load.");
  await expect(alert.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(seek(page)).toHaveCount(0);
  await expect(page.locator(".list-item-body").first()).toBeVisible();
  await expect(page.locator(".card.lyrics")).toBeVisible();
  await expect(page.locator(".lyric-part").first()).toBeVisible();
});

test("Try again after the audio becomes reachable: the player loads and plays", async ({
  page,
  request,
  baseURL,
}) => {
  const code = await makeByApi(request, baseURL!, "rock");
  await page.route(AUDIO_ROUTE, (route) => route.fulfill({ status: 404, body: "" }));
  await page.goto(`/s/${code}`);
  await expect(player(page).getByRole("alert")).toContainText("The song didn't load.");

  await page.unroute(AUDIO_ROUTE);
  await player(page).getByRole("button", { name: "Try again" }).click();

  await expect(seek(page)).toBeVisible();
  await expect(player(page).getByRole("alert")).toHaveCount(0);
  await expect.poll(() => times(page)).toEqual(["0:00", "1:02"]);
  await player(page).getByRole("button", { name: "Play" }).click();
  await expect.poll(() => currentTime(page), { timeout: 10_000 }).toBeGreaterThan(0.5);
});

test("keyboard only: play/pause and seek; touch works too; targets are at least 44 px", async ({
  page,
  request,
  baseURL,
}, testInfo) => {
  const code = await makeByApi(request, baseURL!, "country");
  await page.goto(`/s/${code}`);
  await expect.poll(() => times(page)).toEqual(["0:00", "1:02"]);

  // Tab reaches the play button, then the seek bar.
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
  let reached = false;
  for (let i = 0; i < 30 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = (await focused()) === "Play";
  }
  expect(reached).toBe(true);

  await page.keyboard.press("Space");
  await expect(player(page).getByRole("button", { name: "Pause" })).toBeFocused();
  await expect.poll(() => currentTime(page), { timeout: 10_000 }).toBeGreaterThan(0.2);
  await page.keyboard.press("Enter");
  await expect(player(page).getByRole("button", { name: "Play" })).toBeFocused();
  expect(await paused(page)).toBe(true);

  await page.keyboard.press("Tab");
  expect(await focused()).toBe("Seek");
  await page.keyboard.press("Home");
  await expect(seek(page)).toHaveAttribute("aria-valuenow", "0");
  await page.keyboard.press("ArrowRight");
  await expect(seek(page)).toHaveAttribute("aria-valuenow", "5");
  await page.keyboard.press("ArrowRight");
  await expect(seek(page)).toHaveAttribute("aria-valuenow", "10");
  expect(await currentTime(page)).toBeCloseTo(10, 0);
  await expect(seek(page)).toHaveAttribute("aria-valuetext", "0:10 of 1:02");
  await page.keyboard.press("ArrowLeft");
  await expect(seek(page)).toHaveAttribute("aria-valuenow", "5");
  await page.keyboard.press("End");
  await expect.poll(() => currentTime(page)).toBeGreaterThan(60);

  // Touch (the 390 project has a touch screen) or pointer.
  const touch = !!testInfo.project.use.hasTouch;
  const playButton = player(page).getByRole("button", { name: "Play" });
  await page.keyboard.press("Home");
  if (touch) await playButton.tap();
  else await playButton.click();
  await expect(player(page).getByRole("button", { name: "Pause" })).toBeVisible();
  const box = (await seek(page).boundingBox())!;
  if (touch) await page.touchscreen.tap(box.x + box.width * 0.75, box.y + box.height / 2);
  else await page.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2);
  await expect.poll(() => currentTime(page)).toBeGreaterThan(40);

  // 44 px targets.
  const pauseBox = (await player(page).getByRole("button", { name: "Pause" }).boundingBox())!;
  expect(pauseBox.width).toBeGreaterThanOrEqual(44);
  expect(pauseBox.height).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);

  // Nothing cut off at this width.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const vw = page.viewportSize()!.width;
  const card = (await player(page).boundingBox())!;
  expect(card.x).toBeGreaterThanOrEqual(0);
  expect(card.x + card.width).toBeLessThanOrEqual(vw);
});
