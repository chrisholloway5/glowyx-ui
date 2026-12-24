import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-auto-advance.fixture");
const tag = "@engines";

const panel = async (page: Page) => Number(await page.getByRole("status").textContent());

async function expectMoves(page: Page): Promise<void> {
  const from = await panel(page);
  await expect.poll(() => panel(page)).toBeGreaterThan(from + 1);
}

async function expectWaits(page: Page): Promise<void> {
  const time = page.getByTestId("time");
  await expect(time).toHaveCSS("animation-play-state", "paused");
  const from = await panel(page);
  await page.waitForTimeout(1000);
  expect(await panel(page)).toBe(from);
}

test.beforeEach(async ({ page }) => {
  await open(page);
  await expectMoves(page);
});

test("waits while the pointer is over it", { tag }, async ({ page }) => {
  await page.getByRole("status").hover();
  await expectWaits(page);
  await page.mouse.move(5, 5);
  await expectMoves(page);
});

test("waits for a pointer that was there before the script", { tag }, async ({ page }) => {
  const say = (name: string) =>
    page.evaluate((name) => window.dispatchEvent(new Event(name)), name);
  await say("server");
  // Below the words, which move when the button comes: a new element under the pointer would tell.
  await page.getByRole("region").hover({ position: { x: 100, y: 180 } });
  await say("script");
  await expect(page.getByRole("button", { name: "Stop changing" })).toBeVisible();
  await page.waitForTimeout(1000);
  expect(await panel(page)).toBe(0);
  await page.mouse.move(5, 5);
  await expectMoves(page);
});

test("waits while less than half of it is in view", { tag }, async ({ page }) => {
  await page.evaluate(() => {
    const box = document.querySelector("section") as HTMLElement;
    window.scrollTo(0, box.getBoundingClientRect().top + 120);
  });
  await expectWaits(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectMoves(page);
});

test("waits for the keyboard, and runs when it is asked to", async ({ page }) => {
  await page.getByRole("button", { name: "Elsewhere" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Stop changing" })).toBeFocused();
  await expectWaits(page);
  await page.keyboard.press("Enter");
  await expectWaits(page);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Stop changing" })).toBeFocused();
  await expectMoves(page);
});

test("runs under the pointer that started it, until that goes to the panel", {
  tag,
}, async ({ page }) => {
  await page.getByRole("button", { name: "Stop changing" }).click();
  await expectWaits(page);
  await page.getByRole("button", { name: "Start changing" }).click();
  await expectMoves(page);
  await page.getByRole("status").hover();
  await expectWaits(page);
});
