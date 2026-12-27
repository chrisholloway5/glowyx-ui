import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/contact-log.fixture");

test("in a Field each field keeps its name, and Ctrl+Enter saves", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await render(page);
  const form = page.getByRole("form", { name: "Log a contact" });
  expect(await form.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  await expect(page.getByRole("combobox", { name: "With" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Note" })).toBeVisible();
  await page.getByRole("checkbox", { name: "Reached" }).click();
  await expect(page.getByRole("checkbox", { name: "Reached" })).toBeChecked();
  await page.getByRole("textbox", { name: "Note" }).fill("Asked about flour");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page.getByRole("textbox", { name: "Note" })).toHaveValue("");
  await expect(page.getByRole("radio", { name: /telephone call/ })).toBeFocused();
});

test("a time that can't be read is said at its field and saves nothing", async ({ page }) => {
  await render(page);
  const when = page.getByRole("combobox", { name: "When" });
  await when.click();
  await page.keyboard.type("sometime early");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/^Enter a date, such as/)).toBeVisible();
  await expect(when).toBeFocused();
  expect(await page.title()).not.toContain("Saved");
  await when.fill("");
  // The first press takes what is typed in the field, as Enter does there.
  await page.keyboard.press("Enter");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page).toHaveTitle(/^Saved .*"at":\d+/);
  await expect(page.getByRole("radio", { name: /telephone call/ })).toBeFocused();
});

test("the focus stays in the form when an outcome's next step comes and goes", async ({ page }) => {
  await render(page);
  await page.getByRole("checkbox", { name: "Call back" }).click();
  await page.getByRole("textbox", { name: "Next step" }).fill("Ring again");
  await page.getByRole("textbox", { name: "Note" }).fill("Busy");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page.getByRole("combobox", { name: "Day" })).toBeFocused();
  await expect(page.getByText("The next step needs what and a day.").first()).toBeVisible();
  await page.keyboard.type("2031-05-02");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page).toHaveTitle(/"next":\{"what":"Ring again","day":"2031-05-02"/);
  await expect(page.getByRole("radio", { name: /telephone call/ })).toBeFocused();
});
