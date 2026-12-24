import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("responsive-dialog");

test.use({ contextOptions: { reducedMotion: "reduce" } });

const phone = { width: 390, height: 800 };
const desk = { width: 1024, height: 800 };

async function openBy(page: Page, size: typeof phone) {
  await page.setViewportSize(size);
  await open(page, "Closed");
  const trigger = page.getByRole("button", { name: "Edit profile" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const box = page.getByRole("dialog", { name: "Your profile" });
  await expect(box).toBeVisible();
  return { box, trigger, name: page.getByRole("textbox", { name: "Name" }) };
}

test("a wide window that gets narrow and wide again keeps the dialog and its text", {
  tag: "@engines",
}, async ({ page }) => {
  const { box, name, trigger } = await openBy(page, desk);
  await expect(name).toBeFocused();
  await page.keyboard.type("Ana");
  await page.setViewportSize(phone);
  await expect(box).toHaveAttribute("data-mode", "dialog");
  await expect(name).toHaveValue("Ana");
  await expect(name).toBeFocused();
  await expect(box).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
  await expect(trigger).toBeFocused();
  // The next one is what fits now.
  await page.keyboard.press("Enter");
  await expect(box).toHaveAttribute("data-mode", "sheet");
});

test("on a phone it stands at the bottom, with the focus on itself and large buttons", {
  tag: "@engines",
}, async ({ page }) => {
  const { box, trigger } = await openBy(page, phone);
  await expect(box).toBeFocused();
  const sheet = await box.boundingBox();
  expect(sheet?.width).toBe(phone.width);
  expect(Math.round((sheet?.y ?? 0) + (sheet?.height ?? 0))).toBe(phone.height);
  const save = await page.getByRole("button", { name: "Save" }).boundingBox();
  const cancel = await page.getByRole("button", { name: "Cancel" }).boundingBox();
  expect(save?.height).toBeGreaterThanOrEqual(44);
  expect(save?.width).toBeGreaterThan(phone.width - 40);
  expect(save?.y).toBeLessThan(cancel?.y ?? 0);
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
  await expect(trigger).toBeFocused();
});

for (const [name, size, mode] of [
  ["phone", phone, "sheet"],
  ["desk", desk, "dialog"],
] as const) {
  test(`one that starts open wakes up in the right form: ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await open(page, "Open");
    await expect(page.getByRole("dialog")).toHaveAttribute("data-mode", mode);
  });
}
