import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-assistant", show: "block" };
const sample = "This is a sample: nothing was changed.";

test("forgets one thing from the keyboard, goes on to the next, and asks before all", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const forget = page.getByRole("button", { name: /^Forget “/ });
  await expect(forget).toHaveCount(4);
  const second = await forget.nth(1).getAttribute("aria-label");
  await forget.first().focus();
  await page.keyboard.press("Enter");
  await expect(forget).toHaveCount(3);
  await expect(page.getByRole("button", { name: second ?? "" })).toBeFocused();
  await expect(page.getByText(sample).first()).toBeVisible();
  await page.getByRole("button", { name: "Forget all 3" }).click();
  await page
    .getByRole("dialog", { name: "Forget all 3 things?" })
    .getByRole("button", { name: "Forget all 3" })
    .click();
  await expect(page.getByText("It remembers nothing about you.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Memory" })).toBeFocused();
});

test("goes off with one press, and brings back what was typed when it is on again", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const manner = page.getByRole("textbox", { name: "How it should answer" });
  await page.getByRole("button", { name: "Ask before guessing" }).click();
  await expect(manner).toHaveValue(/Ask me before you guess\.$/);
  const use = page.getByRole("switch", { name: "Use the assistant" });
  await use.click();
  await expect(manner).toBeHidden();
  await expect(page.getByRole("heading", { name: "What it may touch" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Memory" })).toBeVisible();
  await use.click();
  await expect(manner).toHaveValue(/Ask me before you guess\.$/);
});

test("tries the words as they are typed, and chooses for a tool with the arrow keys", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  await page.getByRole("button", { name: "Try it" }).click();
  await expect(page.getByText(/^Two things: the drawings/)).toBeVisible();
  await page.getByRole("textbox", { name: "How it should answer" }).fill("Tell me all of it.");
  await expect(page.getByText("You have changed the words since.")).toBeVisible();
  await page.getByRole("button", { name: "Try it" }).click();
  await expect(page.getByText(/^There are two things left/)).toBeVisible();
  const mail = page.getByRole("radiogroup", { name: "Send mail in your name" });
  await expect(mail.getByRole("radio")).toHaveCount(2);
  await mail.getByRole("radio", { name: "Never" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(mail.getByRole("radio", { name: "Ask" })).toBeChecked();
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(wide).toBe(false);
});

test("in large text on a phone every choice is in view, and what it remembers can be read", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  await page.addStyleTag({ content: "html{font-size:200%}" });
  const calendar = page.getByRole("radiogroup", { name: "Your calendar" });
  await expect(calendar.getByRole("radio")).toHaveCount(3);
  expect(await calendar.evaluate((group) => group.scrollWidth - group.clientWidth)).toBe(0);
  // Beside its button the text had a fifth of the row, three letters on each line.
  const share = await page
    .getByText("You want lengths in metres, never in feet.")
    .evaluate((text) => text.clientWidth / (text.closest("li")?.clientWidth ?? 0));
  expect(share).toBeGreaterThan(0.6);
});
