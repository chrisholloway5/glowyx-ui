import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/message-editor.fixture");

test.use({ viewport: { width: 800, height: 600 } });

const place = () => window.scrollY;

test("it takes the whole column and doesn't scroll a page that shows it", async ({ page }) => {
  await open(page);
  const edit = page.getByRole("button", { name: "Edit two" });
  await edit.scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    const at = [...document.querySelectorAll("button")].find((b) => b.textContent === "Edit two");
    window.scrollBy(0, (at?.getBoundingClientRect().top ?? 0) - 300);
  });
  const before = await page.evaluate(place);
  await edit.click();
  const editor = page.getByRole("form", { name: "Edit message" });
  await expect(editor.getByRole("textbox")).toBeFocused();
  expect((await editor.boundingBox())?.width).toBe(600);
  expect(await page.evaluate(place)).toBe(before);
});

test("it comes into view when a part of it is out of view, and no further", async ({ page }) => {
  await open(page);
  // By the keyboard's click, with the button at the very top: its message is above the window.
  await page.evaluate(() => {
    const at = [...document.querySelectorAll("button")].find((b) => b.textContent === "Edit four");
    window.scrollBy(0, at?.getBoundingClientRect().top ?? 0);
    at?.focus({ preventScroll: true });
  });
  await page.keyboard.press("Enter");
  const editor = page.getByRole("form", { name: "Edit message" });
  await expect(editor.getByRole("textbox")).toBeFocused();
  expect((await editor.boundingBox())?.y).toBeCloseTo(0, 0);
});

test("it grows with its lines up to twelve, and then scrolls", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Edit one" }).click();
  const box = page.getByRole("textbox", { name: "Edit message" });
  const height = () => box.evaluate((el) => el.clientHeight);
  const line = await box.evaluate((el) => Number.parseFloat(getComputedStyle(el).lineHeight));
  const one = await height();
  await box.fill("a\n".repeat(11));
  expect(await height()).toBeCloseTo(one + 11 * line, -0.5);
  await box.fill("a\n".repeat(30));
  expect(await height()).toBeCloseTo(one + 11 * line, -0.5);
  expect(await box.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
});

test("the focus goes back to the button after Send and after Escape", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const edit = page.getByRole("button", { name: "Edit one" });
  await edit.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.type(" more");
  await page.keyboard.press("Enter");
  await expect(page.getByText("one more", { exact: true })).toBeVisible();
  await expect(edit).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(edit).toBeFocused();
});
