import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/previous-next.fixture", "body{margin:0}");
test.use({ viewport: { width: 700, height: 500 } });

async function boxOf(page: Page, name: RegExp) {
  const {
    x = 0,
    y = 0,
    width = 0,
    height = 0,
  } = (await page.getByRole("link", { name }).boundingBox()) ?? {};
  return { x, y, width, height };
}

test("side by side both are as high, and one alone stays at its side", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const before = await boxOf(page, /^Previous: ?Installation$/);
  const after = await boxOf(page, /^Next: ?A title/);
  expect(after.y).toBe(before.y);
  expect(after.height).toBe(before.height);
  expect((await boxOf(page, /Routes/)).x).toBe(after.x);
});

test("in a narrow place they stand below each other", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 500 });
  await open(page);
  const before = await boxOf(page, /Installation/);
  const after = await boxOf(page, /A title/);
  expect(before.width).toBe(320);
  expect(after.y).toBeGreaterThan(before.y + before.height);
});

test("the arrow keys follow the links, but not from a text field", async ({ page }) => {
  await open(page);
  const hash = () => page.evaluate(() => location.hash);
  await page.getByRole("textbox").focus();
  await page.keyboard.press("ArrowRight");
  expect(await hash()).toBe("");
  await page.getByRole("textbox").blur();
  await page.keyboard.press("ArrowRight");
  await expect.poll(hash).toBe("#after");
  await page.keyboard.press("ArrowLeft");
  await expect.poll(hash).toBe("#before");
});
