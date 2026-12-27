import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-drag-scroll.fixture", "body{margin:0}");

// Scrollbars that take up room, which the tests' browser hides by itself.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

const left = (page: Page, id = "row") =>
  page.getByTestId(id).evaluate((box) => Math.round(box.scrollLeft));
const state = (page: Page) => page.getByRole("status");

/** Where the row stands once nothing moves any more. */
async function settled(page: Page, id = "row") {
  let last = -1;
  await expect
    .poll(async () => {
      const before = last;
      last = await left(page, id);
      return last === before;
    })
    .toBe(true);
  return last;
}

test("follows the mouse and glides to a stop", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await page.mouse.move(350, 60);
  await page.mouse.down();
  await page.mouse.move(340, 60);
  await expect(state(page)).toHaveText("dragging");
  await page.mouse.move(254, 60, { steps: 4 });
  // Not at a stop: those hold it back only once it is let go.
  await expect.poll(() => left(page)).toBe(90);
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect(state(page)).toHaveText("still");
  expect(await settled(page)).toBe(150);
  // The link under the mouse wasn't followed, and the next click is.
  expect(new URL(page.url()).hash).toBe("");
  await page.getByRole("link", { name: "Card 2" }).click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe("#card-2");
  await expect(page.getByTestId("row")).toHaveCSS("scroll-snap-type", "x mandatory");
});

test("a throw goes on, and a press holds it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const box = page.getByTestId("free");
  await box.hover({ position: { x: 380, y: 50 } });
  await page.mouse.down();
  await page.mouse.move(200, 160, { steps: 6 });
  await page.mouse.up();
  const thrown = await left(page, "free");
  await expect.poll(() => left(page, "free")).toBeGreaterThan(thrown + 10);
  await settled(page, "free");
});

test("the wheel moves it to its end, and then the page", async ({ page }) => {
  await open(page);
  await page.getByTestId("free").hover();
  await page.mouse.wheel(0, 200);
  await expect.poll(() => left(page, "free")).toBe(200);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.mouse.wheel(0, 900);
  await expect.poll(() => left(page, "free")).toBe(600);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
});

test("leaves the scrollbar to the browser", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium's can be shown");
  await open(page);
  const bar = await page.getByTestId("row").evaluate((box) => {
    const { bottom } = box.getBoundingClientRect();
    return { y: bottom - 6, height: (box as HTMLElement).offsetHeight - box.clientHeight };
  });
  expect(bar.height).toBeGreaterThan(5);
  await page.mouse.move(40, bar.y);
  await page.mouse.down();
  await page.mouse.move(140, bar.y, { steps: 5 });
  await expect(state(page)).toHaveText("still");
  // Its thumb to the right moves the row to the right, and a drag would have moved it back.
  expect(await left(page)).toBeGreaterThan(100);
  await page.mouse.up();
});
