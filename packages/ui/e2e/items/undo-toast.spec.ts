import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("undo-toast");

const archive = (page: Page) => page.getByRole("button", { name: "Archive" });
const log = (page: Page) => page.locator("output");

test("the ring stands still while the focus is on the toast", async ({ page }) => {
  await open(page, "Archive");
  await archive(page).click();
  // Away from the toasts, which a pointer stops as well.
  await page.mouse.move(5, 300);
  const mark = page.locator("[data-slot=toast-timer-mark]");
  const time = () => mark.evaluate((el) => Number(el.getAnimations()[0]?.currentTime));
  await expect.poll(time).toBeGreaterThan(100);
  await page.keyboard.press("F6");
  await expect.poll(() => mark.evaluate((el) => el.getAnimations()[0]?.playState)).toBe("paused");
  const held = await time();
  await page.waitForTimeout(300);
  expect(await time()).toBe(held);
  // To the toast, and on to its button.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(log(page)).toHaveText("undone 1");
  await expect(page.locator("[data-slot=toast]")).toContainText("Restored");
});

test("Ctrl+Z takes back the last one, and leaves a text field its own", async ({ page }) => {
  await open(page, "Archive");
  await archive(page).click();
  await archive(page).click();
  const field = page.getByRole("textbox", { name: "Reply" });
  await field.fill("Thanks");
  await field.press("ControlOrMeta+z");
  await expect(log(page)).toHaveText("");
  await archive(page).focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(log(page)).toHaveText("undone 2");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(log(page)).toHaveText("undone 2, undone 1");
});

test("leaving the page makes final what is still open", async ({ page }) => {
  const next = "http://127.0.0.1:4320/items-fixture/next";
  await page.route(next, (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html>Next" }),
  );
  await open(page, "Archive");
  await archive(page).click();
  await archive(page).click();
  await expect(page.locator("[data-slot=toast]")).toHaveCount(2);
  await page.goto(next);
  expect(await page.evaluate(() => sessionStorage.sent)).toBe("1 true, 2 true, ");
});
