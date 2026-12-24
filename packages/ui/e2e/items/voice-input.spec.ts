import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/voice-input.fixture");

const text = (page: Page) => page.getByLabel("Message");
const boxOf = async (page: Page, name: string) => {
  const box = await page.getByRole("button", { name }).boundingBox();
  if (!box) throw new Error("not drawn");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test("the bar takes the place of the text, and gives it back with its caret", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const prompt = page.locator("form");
  const before = await prompt.boundingBox();
  await text(page).evaluate((box: HTMLTextAreaElement) => {
    box.focus();
    box.setSelectionRange(9, 9);
  });
  await page.getByRole("button", { name: "Dictate" }).click();
  await expect(text(page)).toBeHidden();
  expect(await prompt.boundingBox()).toEqual(before);

  await prompt.getByRole("button", { name: "Done" }).focus();
  await page.keyboard.press("Enter");
  await expect(text(page)).toBeFocused();
  expect(await text(page).evaluate((box: HTMLTextAreaElement) => box.selectionStart)).toBe(9);
  await expect(page.locator("output")).toHaveText("kept");
});

test("a hold ends when it is let go, also where the bar has pushed the button away", async ({
  page,
}) => {
  await open(page);
  const { x, y } = await boxOf(page, "Talk");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await expect(page.getByRole("button", { name: "Stop talking" })).toBeVisible();
  await page.waitForTimeout(350);
  expect((await boxOf(page, "Stop talking")).y).toBeGreaterThan(y + 30);
  await page.mouse.move(x + 2, y);
  await page.mouse.up();
  await expect(page.locator("output")).toHaveText("kept");
  await expect(page.getByRole("button", { name: "Talk" })).toBeVisible();
});

test("a hold that is slid off is thrown away, and a short press goes on", async ({ page }) => {
  await open(page);
  const { x, y } = await boxOf(page, "Talk");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 120, y);
  await expect(page.getByText("Release to cancel").first()).toBeVisible();
  await page.mouse.up();
  await expect(page.locator("output")).toHaveText("thrown away");

  await page.getByRole("button", { name: "Talk" }).click();
  await page.waitForTimeout(400);
  await expect(page.getByRole("button", { name: "Stop talking" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("output")).toHaveText("thrown away");
});

test("the prompt grows where a sentence needs more lines than the text has", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 600 });
  await open(page);
  await page.getByRole("button", { name: "Dictate" }).click();
  const bar = page.locator("form [data-slot=voice-input-controls]");
  await page.locator("form [data-slot=voice-input-sentence]").evaluate((el) => {
    el.textContent = "We can't hear you. Is the microphone on?";
  });
  const inside = await page.locator("form [data-slot=voice-input-sentence]").boundingBox();
  const box = await bar.boundingBox();
  if (!inside || !box) throw new Error("not drawn");
  expect(inside.y).toBeGreaterThanOrEqual(box.y);
  expect(inside.y + inside.height).toBeLessThanOrEqual(box.y + box.height);
});
