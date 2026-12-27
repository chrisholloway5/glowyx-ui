import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./inherited-setting.fixture.js";

const open = fixture("../items/inherited-setting.fixture");

test("moves the focus between the button and the control from the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Set our own" }).first().press("Enter");
  const control = page.getByRole("switch", { name: "Mail" });
  await expect(control).toBeFocused();
  await expect(control).not.toBeChecked();
  await page
    .getByRole("button", { name: /^Back to/ })
    .first()
    .press("Enter");
  await expect(page.getByRole("button", { name: "Set our own" }).first()).toBeFocused();
});

test("does not go on into the control while the key is held", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Set our own" }).first().focus();
  await page.keyboard.down("Enter");
  const control = page.getByRole("switch", { name: "Mail" });
  await expect(control).toBeFocused();
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(control).not.toBeChecked();
});

const kinds = [
  ["slider", (page: Page) => page.getByRole("slider"), "40"],
  ["radio", (page: Page) => page.getByRole("radio", { name: "B" }), null],
  ["checkbox", (page: Page) => page.getByRole("checkbox", { name: "Tick" }), null],
  ["number", (page: Page) => page.getByRole("textbox", { name: "Days" }), "30"],
  ["select", (page: Page) => page.getByRole("combobox", { name: "Language" }), null],
] as const;

for (const [kind, find, value] of kinds) {
  test(`goes into a ${kind} in a form, and a double press doesn't change it`, async ({ page }) => {
    await open(page);
    const setting = page.getByTestId(kind);
    const own = setting.getByRole("button", { name: "Set our own" });
    await own.press("Enter");
    await expect(find(page)).toBeFocused();
    await setting.getByRole("button", { name: /^Back to/ }).press("Enter");
    await expect(own).toBeFocused();
    await own.dblclick();
    await expect(find(page)).toBeVisible();
    await expect(page.getByRole("listbox")).toHaveCount(0);
    if (value !== null) await expect(find(page)).toHaveValue(value);
    if (kind === "radio") await expect(find(page)).toBeChecked();
    if (kind === "checkbox") await expect(find(page)).not.toBeChecked();
  });
}

test("takes a quick press elsewhere, and a later one at the same place", async ({ page }) => {
  await open(page);
  const setting = page.getByTestId("select");
  const own = setting.getByRole("button", { name: "Set our own" });
  const language = page.getByRole("combobox", { name: "Language" });
  const box = await own.boundingBox();
  const at = [(box?.x ?? 0) + 20, (box?.y ?? 0) + 10] as const;
  await page.mouse.click(...at);
  await expect(language).toBeFocused();
  await setting.getByRole("button", { name: /^Back to/ }).click();
  await expect(own).toBeFocused();
  // Longer than any double press.
  await page.waitForTimeout(700);
  await page.mouse.click(...at);
  await expect(language).toBeFocused();
  await page.waitForTimeout(700);
  await page.mouse.click(...at);
  await expect(page.getByRole("listbox")).toBeVisible();
});
