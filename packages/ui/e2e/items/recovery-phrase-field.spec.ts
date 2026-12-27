import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/recovery-phrase-field.fixture");

test("typed words go on, the list lies over the page and the whole is checked", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page);
  const field = (at: number) => page.getByLabel(`Word ${at} of 12`, { exact: true });
  await expect(field(1)).toHaveAttribute("type", "password");
  await field(1).focus();
  await expect(field(1)).toHaveAttribute("type", "text");
  await page.keyboard.type("app");
  const below = async () => (await field(2).boundingBox())?.y;
  const before = await below();
  await expect(page.getByRole("option", { name: "apple" })).toBeVisible();
  expect(await below()).toBe(before);
  await page.getByRole("option", { name: "apple" }).click();
  await expect(field(2)).toBeFocused();
  for (const word of ["bread", "cabin", "candle", "desk", "echo", "frost", "garden"]) {
    await page.keyboard.type(`${word} `);
  }
  for (const word of ["apple", "bread", "cabin", "candle"]) await page.keyboard.type(`${word}\n`);
  await expect(page.getByText("The phrase is right", { exact: true }).first()).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("Backspace in an empty field goes back", async ({ page }) => {
  await open(page);
  const field = (at: number) => page.getByLabel(`Word ${at} of 12`, { exact: true });
  await field(2).focus();
  await page.keyboard.press("Backspace");
  await expect(field(1)).toBeFocused();
});

test("no word gets into the page's HTML, and none comes back with undo", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page);
  const field = (at: number) => page.getByLabel(`Word ${at} of 12`, { exact: true });
  const html = () => page.locator("body").innerHTML();
  await field(1).focus();
  await page.keyboard.type("strangeone ");
  await expect(field(1)).toBeFocused();
  await expect(page.getByText("Word 1 isn't in the list").first()).toBeVisible();
  await field(2).focus();
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/plain", "1. bread 2. cabin 3. strangetwo 4. desk 5. echo");
    const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
    // Firefox takes no data that a script made.
    Object.defineProperty(event, "clipboardData", { value: data });
    document.activeElement?.dispatchEvent(event);
  });
  await expect(field(7)).toBeFocused();
  await expect(field(4)).toHaveValue("strangetwo");
  await expect(page.getByText("Words 1 and 4 aren't in the list").first()).toBeVisible();
  for (const word of ["strangeone", "strangetwo", "bread", "echo"]) {
    expect(await html(), word).not.toContain(word);
  }
  await field(4).focus();
  await expect(field(4)).toHaveAttribute("aria-invalid", "true");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("frost ");
  await expect(field(5)).toBeFocused();
  await expect(field(4)).toHaveAttribute("type", "password");
  await field(1).focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  await page.keyboard.type("apple");
  await field(12).focus();
  await expect(page.getByText(/in the list/).filter({ visible: true })).toHaveCount(0);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("from right to left the words stay from left to right, beside their numbers", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
  const field = page.getByLabel("Word 1 of 12", { exact: true });
  await field.focus();
  await page.keyboard.type("ca");
  const list = await page.getByRole("listbox").boundingBox();
  const box = await field.boundingBox();
  const number = await page
    .locator("[data-slot=recovery-phrase-field-number]")
    .first()
    .boundingBox();
  if (!list || !box || !number) throw new Error("not drawn");
  expect(number.x).toBeGreaterThan(box.x + box.width - 1);
  expect(Math.abs(list.x - box.x)).toBeLessThan(4);
  expect(Math.abs(list.x + list.width - box.x - box.width)).toBeLessThan(6);
  expect(await field.evaluate((element) => getComputedStyle(element).direction)).toBe("ltr");
});
