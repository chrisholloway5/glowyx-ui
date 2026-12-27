import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./access-gate.fixture.js";

const open = fixture("../items/access-gate.fixture");

test("sends nothing by Enter or a press through a greyed submit button", async ({ page }) => {
  await open(page);
  await page.getByRole("textbox", { name: "Name" }).press("Enter");
  const save = page.getByRole("button", { name: "Save" });
  await save.press("Enter");
  await save.press("Space");
  await save.click({ force: true });
  await expect(page.locator("output")).toHaveText("0");
});

test("shows the reason to whoever comes to it with the keyboard", async ({ page }) => {
  await open(page);
  await page.getByRole("textbox", { name: "Name" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Save" })).toBeFocused();
  await expect(page.locator("[data-slot=tooltip-content]")).toHaveText("Only owners can do this");
});

test("leaves every kind of greyed field as it is, by key and by mouse", async ({ page }) => {
  await open(page);
  const text = page.getByLabel("Text");
  await text.focus();
  await page.keyboard.type("xyz");
  await page.keyboard.press("Backspace");
  await expect(text).toHaveValue("Ana");
  const days = page.getByLabel("Days");
  await days.focus();
  await page.keyboard.type("5");
  await page.keyboard.press("ArrowUp");
  await expect(days).toHaveValue("3");
  const pick = page.getByLabel("Pick");
  await pick.focus();
  for (const key of ["c", "ArrowUp", "ArrowLeft", "Home"]) await page.keyboard.press(key);
  await expect(pick).toHaveValue("b");
  const slider = page.getByRole("slider", { name: "Level" });
  await slider.focus();
  for (const key of ["ArrowRight", "Home", "PageUp"]) await page.keyboard.press(key);
  const box = await slider.boundingBox();
  if (box) await page.mouse.click(box.x + box.width / 2 + 80, box.y + box.height / 2);
  await expect(slider).toHaveValue("40");
  await page.getByText("Tick").click({ force: true });
  const tick = page.getByRole("checkbox");
  await expect(tick).not.toBeChecked();
  // What takes the focus says that it is off, and why.
  for (const part of [text, days, pick, slider, tick]) {
    await expect(part).toHaveAccessibleDescription("Only owners can do this");
    await expect(part).toHaveAttribute("aria-disabled", "true");
  }
});
