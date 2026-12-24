import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-leave-guard");

const question = (page: Page) => page.getByRole("alertdialog", { name: "Leave?" });
const button = (page: Page, name: string) => page.getByRole("button", { name });

/** Opens the form with something typed in it, and counts the browser's own questions. */
async function typed(page: Page) {
  const asked: string[] = [];
  page.on("dialog", (dialog) => {
    asked.push(dialog.type());
    void dialog.accept();
  });
  await page.route("**/elsewhere", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><title>Elsewhere</title><link rel="icon" href="data:,">',
    }),
  );
  await open(page, "Form");
  await page.getByLabel("Text").pressSequentially("Dear Ada");
  return asked;
}

test("a link asks once: staying gives the focus back, leaving goes there", {
  tag: "@engines",
}, async ({ page }) => {
  const asked = await typed(page);
  const link = page.getByRole("link", { name: "Elsewhere" });
  await link.click();
  await expect(question(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(question(page)).toHaveCount(0);
  await expect(link).toBeFocused();
  await expect(page.getByLabel("Text")).toHaveValue("Dear Ada");
  await link.press("Enter");
  await button(page, "Leave").click();
  await expect(page).toHaveTitle("Elsewhere");
  expect(asked, "questions of the browser").toEqual([]);
});

test("a link in a menu is held too, and found again when the menu has gone", async ({ page }) => {
  await typed(page);
  await button(page, "Pages").click();
  await page.getByRole("menuitem", { name: "From the menu" }).click();
  await expect(question(page)).toBeVisible();
  await button(page, "Leave").click();
  await expect(page).toHaveTitle("Elsewhere");
});

test("the browser asks before a reload only while something would be lost", async ({ page }) => {
  const asked = await typed(page);
  await page.getByLabel("Text").fill("");
  await page.reload();
  expect(asked).toEqual([]);
  await expect(page.locator("html[data-hydrated]")).toHaveCount(1);
  await page.getByLabel("Text").pressSequentially("Dear Ada");
  await page.reload();
  expect(asked).toEqual(["beforeunload"]);
});
