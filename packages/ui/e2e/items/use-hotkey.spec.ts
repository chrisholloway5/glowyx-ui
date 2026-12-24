import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-hotkey.fixture");
const tag = "@engines";

const heard = (page: Page) => expect(page.getByTestId("heard"));

test("opens a field without typing the key into it", { tag }, async ({ page }) => {
  await open(page);
  await page.keyboard.press("/");
  await expect(page.getByLabel("Search")).toBeFocused();
  await page.keyboard.type("oak/k");
  await expect(page.getByLabel("Search")).toHaveValue("oak/k");
  await heard(page).toHaveText("none");
});

test("leaves editable text its letters and its bold", { tag }, async ({ page }) => {
  await open(page);
  await page.getByLabel("Letter").focus();
  await page.keyboard.press("k");
  await page.keyboard.press("ControlOrMeta+b");
  await heard(page).toHaveText("none");
  await page.keyboard.press("ControlOrMeta+j");
  await heard(page).toHaveText("jump");
});

test("runs a sequence in place of its last letter", async ({ page }) => {
  await open(page);
  await page.keyboard.press("g");
  await page.keyboard.press("k");
  await page.keyboard.press("k");
  await heard(page).toHaveText("g-k k");
});

test("is silent behind a dialog, and comes back", { tag }, async ({ page }) => {
  await open(page);
  await page.keyboard.press("o");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("k");
  await heard(page).toHaveText("none");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("k");
  await heard(page).toHaveText("k");
});

test("knows the browser's own dialog", { tag }, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Open the browser's own" }).click();
  await page.keyboard.press("k");
  await heard(page).toHaveText("none");
  await page.getByRole("button", { name: "Close the browser's own" }).click();
  await page.keyboard.press("k");
  await heard(page).toHaveText("k");
});
