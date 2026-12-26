import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("clip-feed");

const clip = (page: Page, n: number) => page.getByRole("article", { name: `Clip ${n}` });
const inView = (page: Page) => page.locator("[data-current]");
const send = (page: Page, name: string) =>
  page.evaluate((name) => document.dispatchEvent(new Event(name)), name);
const told = (page: Page) =>
  page.evaluate(() => (window as unknown as { told?: string[] }).told ?? []);
/** Which clip fills the feed, as its place on the screen says. */
const fills = (page: Page) =>
  page.getByRole("feed").evaluate((feed) => {
    const box = feed.parentElement?.getBoundingClientRect();
    if (!box) return "";
    const middle = box.top + box.height / 2;
    const one = [...feed.children].find((item) => {
      const { top, bottom, height } = item.getBoundingClientRect();
      return Math.abs((top + bottom) / 2 - middle) < 1.5 && height > 0;
    });
    return one?.getAttribute("aria-label") ?? "none";
  });
const running = (page: Page) =>
  page
    .locator("video")
    .evaluateAll((films) =>
      films
        .filter((film) => !(film as HTMLVideoElement).paused)
        .map((film) => film.closest("article,[role=article]")?.getAttribute("aria-label")),
    );
const wheelOver = async (page: Page, by: number) => {
  const box = await page.getByRole("feed").boundingBox();
  await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, 250);
  await page.mouse.wheel(0, by);
};

/** For what needs a film that runs. All else here holds in every engine. */
const needsFilm = (browserName: string) =>
  test.skip(
    browserName === "webkit" && process.platform !== "darwin",
    "Playwright's WebKit plays nothing on Windows, and on Linux only with what the system has for that",
  );

test.beforeEach(({ page }) => page.setViewportSize({ width: 390, height: 700 }));

test("the clip in view plays, and a turn of the wheel goes to the next, however far it was", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InAPage");
  await expect.poll(() => running(page)).toEqual(["Clip 1"]);
  await wheelOver(page, 1700);
  await expect(inView(page)).toHaveAccessibleName("Clip 2");
  await expect.poll(() => fills(page)).toBe("Clip 2");
  await expect.poll(() => running(page)).toEqual(["Clip 2"]);
  expect(await told(page)).toEqual(["2"]);
  // The one before is back at its start.
  const first = clip(page, 1).locator("video");
  expect(await first.evaluate((film: HTMLVideoElement) => film.currentTime)).toBe(0);
});

test("a hundred clips hold three films at most, and begin where they are told", async ({
  page,
  browserName,
}) => {
  needsFilm(browserName);
  await open(page, "Hundred");
  expect(await fills(page)).toBe("Clip 50");
  await expect.poll(() => running(page)).toEqual(["Clip 50"]);
  await expect(page.locator("video")).toHaveCount(2);
  for (const next of [51, 52, 53]) {
    await page.getByRole("button", { name: "Next clip" }).press("Enter");
    await expect.poll(() => running(page)).toEqual([`Clip ${next}`]);
    await expect(page.locator("video")).toHaveCount(3);
    await expect.poll(() => fills(page)).toBe(`Clip ${next}`);
  }
  expect(await told(page)).toEqual(["51", "52", "53"]);
});

test("Page Down takes the focus along, Tab brings the next clip, and Ctrl and End leaves", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InAPage");
  await clip(page, 1).focus();
  await page.keyboard.press("PageDown");
  await expect(clip(page, 2)).toBeFocused();
  await expect.poll(() => fills(page)).toBe("Clip 2");
  await page.keyboard.press("ArrowDown");
  await expect(clip(page, 3)).toBeFocused();
  await expect.poll(() => fills(page)).toBe("Clip 3");
  // To its button, and from there to the next clip, which the browser brings into view itself.
  await clip(page, 3).getByRole("button", { name: "Like" }).focus();
  await clip(page, 4).focus();
  await expect.poll(() => fills(page)).toBe("Clip 4");
  await expect(inView(page)).toHaveAccessibleName("Clip 4");
  await page.keyboard.press("Control+End");
  await expect(page.getByRole("link", { name: "After" })).toBeFocused();
});

test("clips that come in above or go don't move the one in view", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InAPage");
  await wheelOver(page, 400);
  await expect.poll(() => fills(page)).toBe("Clip 2");
  await send(page, "push");
  await expect(clip(page, 0)).toBeAttached();
  expect(await fills(page)).toBe("Clip 2");
  // Nor does another height.
  await send(page, "shrink");
  await expect.poll(async () => (await clip(page, 2).boundingBox())?.height).toBeLessThan(301);
  await expect.poll(() => fills(page)).toBe("Clip 2");
  // And when it is taken away the next one stands there, with the focus if that was in it.
  await clip(page, 2).getByRole("button", { name: "Like" }).focus();
  await send(page, "remove");
  await expect.poll(() => fills(page)).toBe("Clip 3");
  await expect(clip(page, 3)).toBeFocused();
  await expect(inView(page)).toHaveAccessibleName("Clip 3");
  expect(await told(page)).toEqual(["2", "3"]);
});

test("a film runs on while clips come in above it, and the next one runs when it goes", async ({
  page,
  browserName,
}) => {
  needsFilm(browserName);
  await open(page, "InAPage");
  await wheelOver(page, 400);
  await expect.poll(() => running(page)).toEqual(["Clip 2"]);
  const film = clip(page, 2).locator("video");
  const time = () => film.evaluate((film: HTMLVideoElement) => film.currentTime);
  await expect.poll(time).toBeGreaterThan(0.2);
  const before = await time();
  await send(page, "push");
  await expect(clip(page, 0)).toBeAttached();
  expect(await time()).toBeGreaterThanOrEqual(before);
  expect(await running(page)).toEqual(["Clip 2"]);
  await send(page, "remove");
  await expect.poll(() => running(page)).toEqual(["Clip 3"]);
});

test("a paused clip stays paused after another one, and the sound stays on for all", async ({
  page,
  browserName,
}) => {
  needsFilm(browserName);
  await open(page, "InAPage");
  await expect.poll(() => running(page)).toEqual(["Clip 1"]);
  await page.getByRole("button", { name: "Unmute" }).click();
  await page.mouse.click(195, 250);
  await expect.poll(() => running(page)).toEqual([]);
  await expect(clip(page, 1).locator("[data-slot=clip-feed-sign]")).toBeVisible();
  await wheelOver(page, 400);
  await expect.poll(() => running(page)).toEqual(["Clip 2"]);
  const film = clip(page, 2).locator("video");
  expect(await film.evaluate((film: HTMLVideoElement) => film.muted)).toBe(false);
  await wheelOver(page, -400);
  await expect.poll(() => fills(page)).toBe("Clip 1");
  await expect(inView(page)).toHaveAccessibleName("Clip 1");
  expect(await running(page)).toEqual([]);
});

test("stops when the page is scrolled on, and the page can be scrolled past it", async ({
  page,
  browserName,
}) => {
  needsFilm(browserName);
  await open(page, "InAPage");
  await expect.poll(() => running(page)).toEqual(["Clip 1"]);
  await page.evaluate(() => window.scrollTo(0, 450));
  await expect.poll(() => running(page)).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => running(page)).toEqual(["Clip 1"]);
});

test("with reduced motion nothing plays, and the next clip is there at once", async ({
  page,
  browserName,
}) => {
  needsFilm(browserName);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "InAPage");
  await expect(clip(page, 1).locator("[data-slot=clip-feed-sign]")).toBeVisible();
  await clip(page, 1).focus();
  await page.keyboard.press("PageDown");
  expect(await fills(page)).toBe("Clip 2");
  expect(await running(page)).toEqual([]);
  await expect(page.locator("video")).toHaveCount(2);
  await page.keyboard.press("Space");
  await expect.poll(() => running(page)).toEqual(["Clip 2"]);
});

test("asks once for more, and the buttons stand beside the clip where there is room", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "Paged");
  await expect(clip(page, 6)).toBeAttached();
  expect(await told(page)).toEqual(["more"]);
  const frame = await clip(page, 1).boundingBox();
  const like = await clip(page, 1).getByRole("button", { name: "Like" }).boundingBox();
  const next = await page.getByRole("button", { name: "Next clip" }).boundingBox();
  expect(like?.x).toBeGreaterThan((frame?.x ?? 0) + (frame?.width ?? 0));
  expect(next?.x).toBeGreaterThan((like?.x ?? 0) + (like?.width ?? 0));
  await expect(page.locator("[data-slot=clip-feed-ways]")).toHaveCSS("opacity", "1");
  // On a phone there is none.
  await page.setViewportSize({ width: 320, height: 700 });
  const narrow = await clip(page, 1).boundingBox();
  const over = await clip(page, 1).getByRole("button", { name: "Like" }).boundingBox();
  expect(narrow?.width).toBe(320);
  expect((over?.x ?? 0) + (over?.width ?? 0)).toBeLessThan(320);
  await expect(page.locator("[data-slot=clip-feed-ways]")).toHaveCSS("opacity", "0");
  await page.getByRole("button", { name: "Next clip" }).focus();
  await expect(page.locator("[data-slot=clip-feed-ways]")).toHaveCSS("opacity", "1");
});

test("captions stand above the text and go off for all clips", async ({ page, browserName }) => {
  needsFilm(browserName);
  await open(page, "InAPage");
  await wheelOver(page, 400);
  const words = page.getByText("A line of what is said here.");
  await expect(words).toBeVisible();
  const text = await clip(page, 2).getByText("What clip 2 shows").boundingBox();
  const line = await words.boundingBox();
  expect((line?.y ?? 0) + (line?.height ?? 0)).toBeLessThanOrEqual(text?.y ?? 0);
  await page.getByRole("button", { name: "Captions" }).click();
  await expect(words).toBeHidden();
  await expect(page.getByRole("button", { name: "Captions" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});
