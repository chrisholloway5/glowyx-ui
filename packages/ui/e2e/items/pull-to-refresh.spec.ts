import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/pull-to-refresh.fixture", "body { margin: 0 }");

const feed = (page: Page) => page.getByTestId("feed");
const row = (page: Page, n: number) => page.getByText(`Row ${n}`, { exact: true });
const topOf = async (page: Page, n: number) => (await row(page, n).boundingBox())?.y ?? -999;
const answer = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event("answer")));
const overscroll = (page: Page) =>
  page.getByTestId("box").evaluate((box) => getComputedStyle(box).overscrollBehaviorY);

// Only in Chromium: the WebKit that runs here knows no overscroll-behavior.
test("holds the browser's own pull off, and gives back what was there", async ({ page }) => {
  await open(page);
  expect(await overscroll(page)).toBe("contain");
  const box = await page.getByTestId("box").elementHandle();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(feed(page)).toHaveCount(0);
  expect(await box?.evaluate((box) => (box as HTMLElement).style.overscrollBehaviorY)).toBe("none");
});

test("keeps the place of what one reads when new entries come in above it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Scroll" }).click();
  const before = await topOf(page, 12);
  await page
    .getByRole("button", { name: "Fetch" })
    .evaluate((button: HTMLElement) => button.click());
  await expect(feed(page)).toHaveAttribute("data-state", "refreshing");
  expect(await topOf(page, 12)).toBeCloseTo(before, 0);
  await answer(page);
  await expect(row(page, -3)).toBeAttached();
  await expect(feed(page)).toHaveAttribute("data-state", "rest");
  expect(await topOf(page, 12)).toBeCloseTo(before, 0);
});

test("whoever is at the top sees what is new", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const first = await topOf(page, 0);
  await page.getByRole("button", { name: "Fetch" }).click();
  // The content has made room for the sign.
  await expect.poll(() => topOf(page, 0)).toBeCloseTo(first + 56, 0);
  await answer(page);
  await expect.poll(() => topOf(page, -3)).toBeCloseTo(first, 0);
  await expect(page.getByRole("button", { name: "Fetch" })).toBeFocused();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 700 } });

  /** Real touches, which the browser may take to scroll. Chromium only. */
  async function finger(page: Page) {
    const session = await page.context().newCDPSession(page);
    let at = { x: 0, y: 0 };
    const send = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: object[]) =>
      session.send("Input.dispatchTouchEvent", { type, touchPoints: touchPoints as never });
    return {
      async down(x: number, y: number) {
        at = { x, y };
        await send("touchStart", [at]);
      },
      async move(dx: number, dy: number) {
        const { x, y } = at;
        for (let i = 1; i <= 10; i += 1) {
          at = { x: x + (dx * i) / 10, y: y + (dy * i) / 10 };
          await send("touchMove", [at]);
        }
      },
      up: () => send("touchEnd", []),
    };
  }

  test("pulls the content along, and refreshes when it is let go", async ({ page }) => {
    await open(page);
    const first = await topOf(page, 0);
    const touch = await finger(page);
    await touch.down(150, 150);
    await touch.move(0, 60);
    await expect(feed(page)).toHaveAttribute("data-state", "pulling");
    await expect.poll(() => topOf(page, 0)).toBeGreaterThan(first + 15);
    expect(await topOf(page, 0)).toBeLessThan(first + 40);
    await touch.move(0, 160);
    await expect(feed(page)).toHaveAttribute("data-state", "ready");
    await touch.up();
    await expect(page.getByTestId("runs")).toHaveText("1");
    await expect.poll(() => topOf(page, 0)).toBeCloseTo(first + 56, 0);
    await answer(page);
    await expect.poll(() => topOf(page, -3)).toBeCloseTo(first, 0);
    expect(await page.getByTestId("box").evaluate((box) => box.scrollTop)).toBe(0);
  });

  test("a scroll that arrives at the top stays a scroll", async ({ page }) => {
    await open(page);
    const box = page.getByTestId("box");
    await box.evaluate((box) => box.scrollTo(0, 40));
    const touch = await finger(page);
    await touch.down(150, 150);
    await touch.move(0, 250);
    await expect.poll(() => box.evaluate((box) => box.scrollTop)).toBe(0);
    await expect(feed(page)).toHaveAttribute("data-state", "rest");
    await touch.up();
    // And it still scrolls the other way from the top.
    await touch.down(150, 250);
    await touch.move(0, -120);
    await touch.up();
    await expect.poll(() => box.evaluate((box) => box.scrollTop)).toBeGreaterThan(50);
    await expect(page.getByTestId("runs")).toHaveText("0");
  });

  test("in a drawer the pull is the list's, and the drawer stays", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Open drawer" }).click();
    const target = page.getByText("Drawer row 2", { exact: true });
    await expect(target).toBeVisible();
    // Until it has come to rest.
    await expect
      .poll(() => page.getByRole("dialog").evaluate((it) => it.getAnimations().length))
      .toBe(0);
    const place = await target.boundingBox();
    if (!place) throw new Error("No box");
    const touch = await finger(page);
    await touch.down(place.x + 20, place.y + 10);
    await touch.move(0, 220);
    await expect(page.getByTestId("drawer-feed")).toHaveAttribute("data-state", "ready");
    await touch.up();
    await expect(page.getByTestId("drawer-runs")).toHaveText("1");
    await answer(page);
    await expect(page.getByTestId("drawer-feed")).toHaveAttribute("data-state", "rest");
    await expect(page.getByRole("dialog")).toBeVisible();
  });
});
