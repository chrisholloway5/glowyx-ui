import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/dialog-host.fixture");

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const dialog = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });
const dialogs = (page: Page) => page.locator("[data-slot=dialog-content]");

/** From now on, notes how see-through the newest dialog is in each frame. Slowed, so a busy machine sees some. */
const watch = async (page: Page) => {
  await page.addStyleTag({
    content: "[data-slot=dialog-content] { transition-duration: 600ms !important }",
  });
  await page.evaluate(() => {
    const seen: number[] = [];
    Object.assign(window, { seen });
    const look = () => {
      const all = document.querySelectorAll("[data-slot=dialog-content]");
      const last = all[all.length - 1];
      if (last) seen.push(Number(getComputedStyle(last).opacity));
      requestAnimationFrame(look);
    };
    look();
  });
};
const seen = (page: Page) =>
  page.evaluate(() => (window as unknown as { seen: number[] }).seen.splice(0));

const between = (opacity: number) => opacity > 0 && opacity < 1;

test("a dialog fades in, answers at once, and fades out before it goes", async ({ page }) => {
  await open(page);
  await watch(page);
  await button(page, "Ask").click();
  await expect.poll(async () => (await seen(page)).at(-1)).toBe(1);
  await button(page, "Yes").click();
  await expect(page.getByRole("status")).toHaveText("Yes to First");
  await expect(dialogs(page)).toHaveCount(0);
  const frames = await seen(page);
  expect(frames.some(between), "frames of the closing animation").toBe(true);
  expect(frames.at(-1)).toBeLessThan(0.5);
});

test("it also fades in", async ({ page }) => {
  await open(page);
  await watch(page);
  await button(page, "Ask").click();
  const frames: number[] = [];
  await expect
    .poll(async () => {
      frames.push(...(await seen(page)));
      return frames.at(-1);
    })
    .toBe(1);
  expect(frames.some(between), "frames of the opening animation").toBe(true);
});

test("focus goes back to the button that asked", async ({ page }) => {
  await open(page);
  await button(page, "Ask").click();
  await expect(dialog(page, "First")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("status")).toHaveText("Dismissed");
  await expect(dialogs(page)).toHaveCount(0);
  await expect(button(page, "Ask")).toBeFocused();
});

for (const by of ["mouse", "keyboard"] as const) {
  test(`focus goes to the menu's button after an item opened it by ${by}`, async ({ page }) => {
    await open(page);
    if (by === "mouse") {
      await button(page, "Actions").click();
      await page.getByRole("menuitem", { name: "Open" }).click();
    } else {
      await button(page, "Actions").focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menuitem", { name: "Open" })).toBeFocused();
      await page.keyboard.press("Enter");
    }
    await expect(dialog(page, "From the menu")).toBeVisible();
    await expect(page.getByRole("menu")).toHaveCount(0);
    // The menu's own way of giving focus back doesn't take it out of the dialog.
    await expect(dialog(page, "From the menu").locator(":focus")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(dialogs(page)).toHaveCount(0);
    await expect(button(page, "Actions")).toBeFocused();
  });
}

test("focus finds its way back from a second dialog, opened as the first one closed", async ({
  page,
}) => {
  await open(page);
  await button(page, "Ask twice").click();
  await dialog(page, "Question 1").getByRole("button", { name: "Yes" }).click();
  await expect(dialog(page, "Question 2").locator(":focus")).toHaveCount(1);
  await expect(dialogs(page)).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialogs(page)).toHaveCount(0);
  await expect(button(page, "Ask twice")).toBeFocused();
});

test("Escape and a press on the backdrop close the dialog on top alone", async ({ page }) => {
  await open(page);
  await button(page, "Ask").click();
  for (const dismiss of [() => page.keyboard.press("Escape"), () => page.mouse.click(5, 5)]) {
    await dialog(page, "First").getByRole("button", { name: "Another" }).click();
    // Escape goes to the dialog that has focus.
    await expect(dialog(page, "Second").locator(":focus")).toHaveCount(1);
    await dismiss();
    await expect(dialogs(page)).toHaveCount(1);
    await expect(dialog(page, "First")).toBeVisible();
    await expect(button(page, "Another")).toBeFocused();
  }
});
