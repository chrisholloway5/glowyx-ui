import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/transcript.fixture");

const goTo = (page: Page, time: number) =>
  page.evaluate((time) => (window as unknown as { goTo: (time: number) => void }).goTo(time), time);
const pageTop = (page: Page) => page.evaluate(() => window.scrollY);
const line = (page: Page, i: number) =>
  page.locator("[data-slot=transcript-cue]").filter({ hasText: `in line ${i}.` });
const back = (page: Page) => page.getByRole("button", { name: "Back to now" });
const body = (page: Page) => page.locator("[data-slot=transcript-body]");

test("follows in its own box, however far, and never moves the page", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  for (const i of [20, 200, 3]) {
    await goTo(page, i * 2 + 1);
    await expect(line(page, i).locator("[aria-current]")).toBeVisible();
    // Far lines have a height only once they are near, and the place is still found.
    await expect(line(page, i)).toBeInViewport({ ratio: 1 });
  }
  expect(await pageTop(page)).toBe(0);
});

test("the wheel takes over, and the button leads back", async ({ page }) => {
  await open(page);
  await goTo(page, 41);
  await expect(line(page, 20)).toBeInViewport();
  await body(page).hover();
  await page.mouse.wheel(0, 900);
  await expect(back(page)).toBeVisible();
  await expect(line(page, 20)).not.toBeInViewport();
  // At the end the button stands below the last line, not on it.
  await body(page).evaluate((box) => box.scrollTo(0, box.scrollHeight));
  await expect
    .poll(async () => {
      const last = await line(page, 299).boundingBox();
      const button = await back(page).boundingBox();
      return (button?.y ?? 0) - ((last?.y ?? 0) + (last?.height ?? 0));
    })
    .toBeGreaterThanOrEqual(0);
  await goTo(page, 43);
  await expect(line(page, 21)).not.toBeInViewport();
  await back(page).click();
  await expect(line(page, 21)).toBeInViewport({ ratio: 1 });
  await expect(back(page)).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Transcript" })).toBeFocused();
});

test("a press jumps, a selection doesn't", async ({ page }) => {
  await open(page);
  await goTo(page, 1);
  await line(page, 2).getByText("This is what").click();
  await expect(line(page, 2).locator("[aria-current]")).toBeVisible();
  // Firefox marks nothing where the mouse is outside the window.
  await line(page, 4).scrollIntoViewIfNeeded();
  const words = await line(page, 4).locator("[data-slot=transcript-words]").boundingBox();
  if (!words) throw new Error("The line isn't there.");
  await page.mouse.move(words.x + 4, words.y + 8);
  await page.mouse.down();
  await page.mouse.move(words.x + 120, words.y + 8, { steps: 4 });
  await page.mouse.up();
  await expect(line(page, 2).locator("[aria-current]")).toBeVisible();
  expect(await page.evaluate(() => String(getSelection()))).toContain("is is what");
});

test("Tab stops the following and shows each time", async ({ page }) => {
  await open(page);
  await goTo(page, 1);
  await page.getByRole("textbox").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(back(page)).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(back(page)).toHaveCount(0);
});

test("the search brings a far match into sight, and not by the page", async ({ page }) => {
  await open(page);
  await page.getByRole("textbox").fill("LIGHTHOUSE");
  await expect(page.locator("mark")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[data-slot=transcript-count]")).toHaveText("1 of 1");
  expect(await pageTop(page)).toBe(0);
});
