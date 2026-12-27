import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/date-text-input.fixture");

/** A Thursday. On a Saturday "next friday" has one reading only, since the coming one is in the next week. */
const onThursday = (page: Page) => page.clock.setFixedTime("2026-12-24T12:00:00Z");

test("typed from the label, the first Enter takes the date and the second sends it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByText("Due date", { exact: true }).click();
  const input = page.getByRole("combobox", { name: "Due date" });
  await expect(input).toBeFocused();
  await page.keyboard.type("24 dec 2027");
  await page.keyboard.press("Enter");
  await expect(input).toHaveValue("24 December 2027");
  await expect(page.locator("output")).toHaveText("");
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("2027-12-24");
});

test("a text with two readings lists both, and the arrows choose", { tag: "@engines" }, async ({
  page,
}) => {
  await onThursday(page);
  await open(page);
  const input = page.getByRole("combobox", { name: "Due date" });
  await input.fill("next friday");
  const options = page.getByRole("option");
  await expect(options).toHaveCount(2);
  const second = await options.nth(1).locator("[data-slot=date-text-input-option]").textContent();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(options).toHaveCount(0);
  await expect(page.locator("[data-slot=date-text-input-reading]")).toHaveText(second ?? "");
  await expect(input).toBeFocused();
});

test("nothing below moves while somebody types", async ({ page }) => {
  await open(page);
  const save = page.getByRole("button", { name: "Save" });
  const y = async () => (await save.boundingBox())?.y;
  const before = await y();
  for (const text of ["t", "tomorrow", "nothing", ""]) {
    await page.getByRole("combobox", { name: "Due date" }).fill(text);
    expect(await y()).toBe(before);
  }
});

test("in a dialog, Escape closes the list first and then the dialog", {
  tag: "@engines",
}, async ({ page }) => {
  await onThursday(page);
  await open(page);
  await page.getByRole("button", { name: "Edit" }).click();
  const input = page.getByRole("combobox", { name: "Start" });
  await input.fill("next friday");
  await expect(page.getByRole("option")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(input).toHaveValue("next friday");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
