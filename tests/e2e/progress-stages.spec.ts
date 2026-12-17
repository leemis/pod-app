import { expect, test } from "@playwright/test";

// BUG-30 (REQ-7): every stage, starting with "Reading your notes", is the current stage and is
// announced long enough for a screen reader. The fakes answer at once, so the stream's stage lines
// arrive together; the progress screen still holds each stage for about 1.5 s, in order. A script
// records every text the status region shows, with the time it appeared.

const NOTES = [
  "Christmas party planning, Dec 1.",
  "The party moves to the 19th so the warehouse team can come.",
  "Sam books the room and the caterer by Friday.",
  "Everyone brings one wrapped gift under twenty dollars.",
  "The playlist is Jo's job this year.",
  "Next check-in is Monday at noon.",
].join("\n");

const ANNOUNCED = ["Reading your notes…", "Finding the takeaways…", "Writing the lyrics…", "Recording the song…"];

declare global {
  interface Window {
    __announced: { t: number; text: string }[];
  }
}

function recordStatus() {
  window.__announced = [];
  let last: string | null = null;
  new MutationObserver(() => {
    const text = document.querySelector(".making [role=status]")?.textContent ?? null;
    if (text !== null && text !== last) window.__announced.push({ t: performance.now(), text });
    last = text;
  }).observe(document, { subtree: true, childList: true, characterData: true });
}

test("each stage, reading first, is current and announced for about 1.5 s before the next", async ({ page }) => {
  await page.addInitScript(recordStatus);
  await page.goto("/");
  await page.getByRole("textbox", { name: "Your notes" }).fill(NOTES);
  await page.locator("label.genre", { hasText: "Christmas" }).click();
  await page.getByRole("button", { name: "Make my song" }).click();

  await expect(page).toHaveURL(/\/s\/[A-Za-z0-9]{10}$/, { timeout: 15_000 });
  const announced = await page.evaluate(() => window.__announced);
  const stages = announced.filter((a) => ANNOUNCED.includes(a.text));
  expect(stages.map((a) => a.text)).toEqual(ANNOUNCED);
  for (let i = 1; i < stages.length; i++) {
    expect(stages[i].t - stages[i - 1].t, `${stages[i - 1].text} held`).toBeGreaterThanOrEqual(1200);
  }
});
