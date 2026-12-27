import { expect, type Page, test } from "@playwright/test";
import { blockFromServer } from "./block-from-server.js";
import { openPiece } from "./page.js";

const show = { id: "announcement-line", show: "block" };
const fromServer = blockFromServer("announcement-line");
const after = '<header><a href="#home">Home</a></header><main style="height:200vh">Page</main>';

const line = (page: Page) => page.getByRole("region", { name: "Announcement" });
const close = (page: Page) => page.getByRole("button", { name: "Close this announcement" });

/** Notes in every frame where the page's header stands. */
const watchHeader = (page: Page) =>
  page.addInitScript(() => {
    const seen: number[] = [];
    Object.assign(window, { seen });
    const look = () => {
      const header = document.querySelector("header");
      if (header) seen.push(Math.round(header.getBoundingClientRect().top));
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
const seenAt = (page: Page) =>
  page.evaluate(() => [...new Set((window as unknown as { seen: number[] }).seen)]);

test("nothing moves while the page wakes up, before it is closed and after", async ({ page }) => {
  await watchHeader(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await fromServer(page, { after, hydrate: 400 });
  await expect(line(page)).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "");
  await page.waitForTimeout(300);
  expect(await seenAt(page)).toEqual([40]);

  await close(page).click();
  await expect(line(page)).toHaveCount(0);
  // It is written down a moment later.
  await expect.poll(() => page.evaluate(() => localStorage.length)).toBe(1);

  await fromServer(page, { after, hydrate: 400 });
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "");
  await page.waitForTimeout(300);
  expect(await seenAt(page)).toEqual([0]);
  await expect(line(page)).toHaveCount(0);

  // Another message is there from the first frame on, too.
  const message = { id: "spring", text: "The spring glazes are here." };
  await fromServer(page, { after, hydrate: 400, props: { message } });
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "");
  await page.waitForTimeout(300);
  expect(await seenAt(page)).toEqual([40]);
  await expect(line(page)).toContainText("The spring glazes are here.");
});

test("has the words in the middle of the page, with the button and without it", async ({
  page,
}) => {
  for (const width of [768, 1280]) {
    await page.setViewportSize({ width, height: 700 });
    for (const closable of [true, false]) {
      await openPiece(page, show, { props: { closable } });
      const middle = await line(page).evaluate((bar) => {
        const words = document.createRange();
        words.selectNodeContents(bar.querySelector("[data-slot=banner-text]") as Element);
        const boxes = [...words.getClientRects()].filter((box) => box.width > 0);
        const left = Math.min(...boxes.map((box) => box.left));
        const right = Math.max(...boxes.map((box) => box.right));
        return (left + right) / 2;
      });
      expect(Math.abs(middle - width / 2), `${width} ${closable}`).toBeLessThanOrEqual(1);
      expect((await line(page).boundingBox())?.height).toBeCloseTo(40, 0);
    }
  }
});

test("takes two lines at most on a phone, with a button as large as a finger", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  const bar = await line(page).boundingBox();
  expect(bar?.height ?? 99).toBeLessThanOrEqual(60);
  await expect(page.getByText("coats and bags for a third less.")).toBeVisible();
  await expect(page.getByText("until 31 January")).toBeHidden();
  // Beside its cross, and still on it.
  const cross = await close(page).boundingBox();
  if (!cross) throw new Error("There is no button");
  expect(cross.width).toBe(32);
  await page.mouse.click(cross.x - 3, cross.y + cross.height + 3);
  await expect(line(page)).toHaveCount(0);
});

test("hands the focus to the header when it is closed with the keyboard", async ({ page }) => {
  await fromServer(page, { after });
  await close(page).focus();
  await page.keyboard.press("Enter");
  await expect(line(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Home" })).toBeFocused();
});

test("without scripts it says its sentence, and has no button that does nothing", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await fromServer(page, { after, hydrate: "never" });
  await expect(line(page)).toBeVisible();
  await expect(page.getByRole("link", { name: "See what is reduced" })).toBeVisible();
  await expect(close(page)).toBeHidden();
  await context.close();
});

test("comes back on its page in the docs", async ({ page }) => {
  await openPiece(page, show);
  await close(page).click();
  await expect(line(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Show it again" }).click();
  await expect(line(page)).toBeVisible();
});
