import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("event-form");

const sent = (page: Page) => page.locator("output");
const title = (page: Page) => page.getByRole("textbox", { name: "Title" });
const hours = (page: Page, field: string) =>
  page.getByRole("group", { name: field }).getByRole("spinbutton", { name: "hour" });

test("a small form asks before it throws away what was typed", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Quick");
  const trigger = page.getByRole("button", { name: "New event" });
  const panel = page.getByRole("dialog", { name: "New event" });
  await trigger.click();
  await expect(title(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await trigger.click();
  await title(page).fill("Tea");
  await page.keyboard.press("Escape");
  const question = page.getByRole("alertdialog");
  await expect(question).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(question).toHaveCount(0);
  await expect(title(page)).toHaveValue("Tea");
  await title(page).press("Escape");
  await question.getByRole("button", { name: "Leave" }).click();
  await expect(panel).toHaveCount(0);
});

test("the end moves along with the start, and none before it is saved", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Single");
  await hours(page, "Starts").click();
  await page.keyboard.type("16");
  await expect(hours(page, "Ends")).toHaveValue("17");
  await hours(page, "Ends").click();
  await page.keyboard.type("09");
  await title(page).press("Enter");
  await expect(sent(page)).toHaveText("");
  await hours(page, "Ends").click();
  await page.keyboard.type("18");
  await title(page).press("Enter");
  await expect(sent(page)).toHaveText("Tea 2026-12-24T16:00 2026-12-24T18:00");
});

test("a series asks what a change is for, by keys alone", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Series");
  await title(page).fill("Clay");
  await title(page).press("Enter");
  const question = page.getByRole("alertdialog");
  await expect(question.getByRole("radio").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(question).toHaveCount(0);
  await expect(title(page)).toBeFocused();
  await expect(sent(page)).toHaveText("");
  await title(page).press("Enter");
  await expect(question.getByRole("radio").first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await question.getByRole("button", { name: "Save" }).press("Enter");
  await expect(question).toHaveCount(0);
  await expect(sent(page)).toHaveText(
    "Clay 2026-12-24T18:00 2026-12-24T19:30 FREQ=WEEKLY;BYDAY=TH following",
  );
});

test("nothing is wider than a narrow place", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Narrow");
  const form = page.locator("[data-slot=event-form]");
  expect(await form.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  const right = await form.evaluate((element) => element.getBoundingClientRect().right);
  const parts = await form
    .locator("button, input:not([type=hidden]):not([aria-hidden]), select, textarea")
    .evaluateAll((all) => all.map((element) => element.getBoundingClientRect().right));
  for (const part of parts) expect(part).toBeLessThanOrEqual(right + 1);
});
