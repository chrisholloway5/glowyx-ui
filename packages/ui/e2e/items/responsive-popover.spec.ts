import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("responsive-popover");

test.use({ contextOptions: { reducedMotion: "reduce" } });

const phone = { width: 375, height: 700 };
const desk = { width: 1280, height: 800 };

async function openBy(page: Page, size: typeof phone) {
  await page.setViewportSize(size);
  await open(page, "Closed");
  const trigger = page.getByRole("button", { name: "Filter" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const box = page.getByRole("dialog", { name: "Filter orders" });
  await expect(box).toBeVisible();
  return { box, trigger, paid: page.getByRole("checkbox", { name: "Paid" }) };
}

test("beside its button on a wide screen, and as it was in a window that gets narrow", {
  tag: "@engines",
}, async ({ page }) => {
  const { box, trigger, paid } = await openBy(page, desk);
  await expect(paid).toBeFocused();
  const [panel, button] = [await box.boundingBox(), await trigger.boundingBox()];
  expect(panel?.width).toBe(288);
  expect(panel?.y).toBeCloseTo((button?.y ?? 0) + (button?.height ?? 0) + 4, 0);
  await page.keyboard.press("Space");
  await page.setViewportSize(phone);
  await expect(box).toHaveAttribute("data-mode", "popover");
  await expect(paid).toBeChecked();
  await expect(box).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(box).toHaveAttribute("data-mode", "sheet");
});

test("a sheet on a phone, with a select over it that nothing cuts off", {
  tag: "@engines",
}, async ({ page }) => {
  const { box, trigger } = await openBy(page, phone);
  await expect(box).toBeFocused();
  const sheet = await box.boundingBox();
  expect(sheet?.width).toBe(phone.width);
  expect(Math.round((sheet?.y ?? 0) + (sheet?.height ?? 0))).toBe(phone.height);
  const apply = await page.getByRole("button", { name: "Apply" }).boundingBox();
  expect(apply?.height).toBeGreaterThanOrEqual(44);
  expect(apply?.width).toBeGreaterThan(phone.width - 50);

  await page.getByRole("combobox", { name: "Year" }).click();
  const first = page.getByRole("option", { name: "2019" });
  await expect(first).toBeInViewport({ ratio: 1 });
  await first.click();
  await expect(page.getByRole("combobox", { name: "Year" })).toHaveText("2019");
  await expect(box).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();
  await expect(trigger).toBeFocused();
});

for (const [name, size, mode] of [
  ["phone", phone, "sheet"],
  ["desk", desk, "popover"],
] as const) {
  test(`one that starts open wakes up in the right form: ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await open(page, "Open");
    const box = page.getByRole("dialog", { name: "Filter orders" });
    await expect(box).toHaveAttribute("data-mode", mode);
    await expect(box).toBeInViewport({ ratio: 1 });
  });
}
