import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-enter-to-next");

test("goes through controls of all kinds, and sends the form once", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Gate");
  const enter = () => page.keyboard.press("Enter");
  await page.getByLabel("Plate").focus();
  await enter();
  const gate = page.getByRole("combobox", { name: "Gate" });
  await expect(gate).toBeFocused();
  // Its list opens with the arrows, and Enter then chooses.
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { name: "South" })).toBeVisible();
  await page.getByRole("option", { name: "South" }).focus();
  await enter();
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(gate).toBeFocused();
  await expect(gate).toHaveText("South");
  await enter();
  await expect(page.getByRole("checkbox")).toBeFocused();
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await enter();
  await expect(page.getByLabel("Large")).toBeFocused();
  await enter();
  await expect(page.getByLabel("Weight")).toBeFocused();
  // As Tab does, it has chosen the number, so that typing writes over it.
  await page.keyboard.type("7");
  await expect(page.getByLabel("Weight")).toHaveValue("7");
  await page.keyboard.press("Shift+Enter");
  await expect(page.getByLabel("Large")).toBeFocused();
  await enter();
  await expect(page.locator("output")).toHaveText("");
  await enter();
  await expect(page.locator("output")).toHaveText(
    "plate=KA 204&gate=south&size=large&weight=7&how=now",
  );
});

test("sends nothing for an Enter that is held", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Gate");
  await page.getByLabel("Plate").focus();
  // Each further one is a repeated press.
  for (let press = 0; press < 8; press += 1) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(page.getByRole("combobox", { name: "Gate" })).toBeFocused();
  await expect(page.locator("output")).toHaveText("");
});

test("goes through the library's other fields, and out of suggestions that nobody took", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Others");
  const enter = () => page.keyboard.press("Enter");
  const town = page.getByRole("combobox", { name: "Town" });
  const fruit = page.getByRole("combobox", { name: "Fruit" });
  await town.focus();
  await page.keyboard.type("Ber");
  await expect(page.getByRole("option", { name: "Berlin" })).toBeVisible();
  await enter();
  await expect(fruit).toBeFocused();
  await expect(town).toHaveValue("Ber");
  await expect(page.getByRole("option")).toHaveCount(0);
  // With a marked entry Enter takes that one first.
  await page.keyboard.type("Ban");
  await expect(page.getByRole("option", { name: "Banana" })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await enter();
  await expect(fruit).toHaveValue("Banana");
  await expect(fruit).toBeFocused();
  await enter();
  await expect(page.getByRole("textbox", { name: "Guests" })).toBeFocused();
  await enter();
  await expect(page.getByRole("radio", { name: "Pro" })).toBeFocused();
  await enter();
  await expect(page.getByRole("slider")).toBeFocused();
  await enter();
  const words = page.getByRole("textbox", { name: "Words" });
  await expect(words).toBeFocused();
  // What is typed becomes a tag, and only an empty field lets go.
  await page.keyboard.type("spelt");
  await enter();
  await expect(words).toBeFocused();
  await expect(words).toHaveValue("");
  await enter();
  const day = page.getByRole("spinbutton");
  for (const part of [0, 1, 2]) {
    await expect(day.nth(part)).toBeFocused();
    await enter();
  }
  await expect(page.getByRole("switch")).toBeFocused();
  await enter();
  await expect(page.getByRole("textbox", { name: "Note" })).toBeFocused();
  await enter();
  await expect(page.getByRole("textbox", { name: "End" })).toBeFocused();
  await expect(page.locator("output")).toHaveText("0");
  await enter();
  await expect(page.locator("output")).toHaveText("1");
});
