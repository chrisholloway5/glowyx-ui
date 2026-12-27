import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("edit-notice");

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("a newer version leaves what is typed, and the caret, where they are", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "WhileTyping");
  const title = page.getByRole("textbox", { name: "Title" });
  await title.focus();
  await page.keyboard.type("Sumer");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  const reload = page.getByRole("button", { name: "Load new version" });
  await expect(reload).toBeVisible();
  await expect(title).toBeFocused();
  await page.keyboard.type("m");
  await expect(title).toHaveValue("Summer");
  // From its button the focus stays in the place of the notice.
  await reload.focus();
  await page.keyboard.press("Enter");
  await expect(reload).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(title).toBeFocused();
});

test("a notice without a status takes no room, and a narrow one stays inside", async ({ page }) => {
  await open(page, "Narrow");
  const order = page.getByText("Order 1042");
  expect(
    await order.evaluate(
      (element) =>
        element.getBoundingClientRect().top -
        (element.parentElement as Element).getBoundingClientRect().top,
    ),
  ).toBe(0);
  const bar = page.locator("[data-status=locked]");
  expect((await bar.boundingBox())?.width).toBe(280);
  expect(await bar.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  const text = await page.getByText("only read it").boundingBox();
  const ask = await page.getByRole("button", { name: "Ask for it" }).boundingBox();
  expect(ask?.y).toBeGreaterThan((text?.y ?? 0) + (text?.height ?? 0) - 1);
});

test("choosing with the keyboard, by a press on a value, and after a long value is unfolded", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 640 });
  await open(page, "Conflict");
  await page.getByRole("button", { name: "Compare" }).focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Choose what to keep" });
  await expect(dialog).toBeInViewport({ ratio: 1 });
  const text = dialog.getByRole("radiogroup", { name: "Text" });

  // Unfolding is not choosing.
  const card = text.locator("[data-slot=edit-conflict-value]").first();
  expect((await card.boundingBox())?.height).toBeLessThan(220);
  await text.getByRole("button", { name: "Show more" }).click();
  await expect.poll(async () => (await card.boundingBox())?.height).toBeGreaterThan(500);
  await expect(text.getByRole("radio", { checked: true })).toHaveCount(0);

  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toContainText("Still to choose: Text, Title");
  const mine = text.getByRole("radio", { name: "Yours" });
  await expect(mine).toBeFocused();
  await expect(mine).toBeInViewport();
  await page.keyboard.press("ArrowDown");
  await expect(text.getByRole("radio", { name: "Ana’s" })).toBeChecked();

  // On the value, over which the label lies.
  const hers = dialog.locator("[data-slot=edit-conflict-value]", { hasText: "Her plan" });
  await hers.click({ position: { x: 100, y: 50 } });
  await expect(dialog.getByRole("radio", { name: "Ana’s" }).nth(1)).toBeChecked();
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator("output")).toHaveText("Her plan");
  await expect(page.getByRole("button", { name: "Compare" })).toBeFocused();
});
