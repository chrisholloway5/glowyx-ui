import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("recurrence-editor");

const sentence = (page: Page) => page.locator("[data-slot=recurrence-editor-sentence]");
const sent = (page: Page) => page.locator("output");

test("an end that is typed before the start says so, and the rule stays right", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Until");
  const end = page.getByRole("group", { name: "Last day" });
  await end.getByRole("spinbutton").first().click();
  await page.keyboard.type("01122026");
  await expect(page.getByText("On 24 December 2026 at the earliest")).toBeVisible();
  await expect(sentence(page)).toHaveText("Every day until 24 January 2027");
  // What was typed is no answer, so it goes once the field is left.
  await page.getByRole("combobox", { name: "Repeats" }).focus();
  await expect(page.getByText("at the earliest")).toHaveCount(0);
  await expect(end.getByRole("spinbutton").first()).toHaveValue("24");
  await end.getByRole("spinbutton").first().click();
  await page.keyboard.type("31122026");
  await expect(sentence(page)).toHaveText("Every day until 31 December 2026");
});

test("an emptied number is 1 once it is left, and Enter sends the rule once", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Weekly");
  const box = page.getByRole("textbox", { name: /^Every week/ });
  await box.fill("");
  await expect(sentence(page)).toHaveText("Every week on Thursday");
  await expect(box).toHaveValue("");
  await page.keyboard.press("Tab");
  await expect(box).toHaveValue("1");
  await box.fill("4");
  await page.keyboard.press("Enter");
  await expect(sent(page)).toHaveText("FREQ=WEEKLY;INTERVAL=4");
});

test("nothing is wider than a narrow place", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Narrow");
  const editor = page.locator("[data-slot=recurrence-editor]");
  expect(await editor.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  const days = page.getByRole("button", { name: /day$/ });
  await expect(days).toHaveCount(7);
});

test("a custom rule is made in a dialog, and the focus comes back", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Short");
  const select = page.locator("[data-slot=recurrence-select]");
  await expect(select).toHaveAccessibleName("Shift");
  await select.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "Doesn't repeat" })).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Repeats" });
  await expect(dialog).toBeVisible();
  await expect
    .poll(() => dialog.evaluate((element) => element.contains(document.activeElement)))
    .toBe(true);

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(select).toBeFocused();
  await expect(select).toHaveText("Doesn't repeat");

  await select.click();
  await page.getByRole("option", { name: "Custom…" }).click();
  await dialog.getByRole("button", { name: "Monday" }).click();
  await dialog.getByRole("combobox", { name: "Ends" }).selectOption("On a day");
  // The calendar opens over the dialog, which stays.
  await dialog.getByRole("button", { name: /^Change date/ }).click();
  await page.getByRole("button", { name: /25 March 2027/ }).click();
  await expect(sentence(page)).toHaveText("Every week on Monday and Thursday until 25 March 2027");
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(select).toBeFocused();
  await expect(select).toHaveText("Every week on Monday and Thursday until 25 March 2027");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(sent(page)).toHaveText("FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20270325");
});

test("never is sent as an empty text", async ({ page }) => {
  await open(page, "Short");
  await page.locator("[data-slot=recurrence-select]").click();
  await page.getByRole("option", { name: "Every day" }).click();
  await page.locator("[data-slot=recurrence-select]").click();
  await page.getByRole("option", { name: "Doesn't repeat" }).click();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(sent(page)).toHaveText("");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(sent(page)).toHaveText("|");
});
