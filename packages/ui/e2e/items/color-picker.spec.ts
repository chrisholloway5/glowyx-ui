import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/color-picker.fixture");
const everywhere = { tag: "@engines" };

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};
const group = (page: Page, name: string) => page.getByRole("group", { name, exact: true });
const code = (within: Locator) => within.getByRole("textbox", { name: "Colour code" });

for (const dir of ["ltr", "rtl"] as const) {
  test(`the thumb is where the pointer is, ${dir}`, everywhere, async ({ page }) => {
    await open(page);
    const picker = group(page, dir);
    const area = picker.locator("[data-slot=color-picker-area]");
    const thumb = area.locator("[data-slot=color-picker-thumb]");
    await area.scrollIntoViewIfNeeded();
    const box = await boxOf(area);
    const at = { x: box.x + box.width * 0.25, y: box.y + box.height * 0.5 };
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await expect
      .poll(async () => {
        const { x, y, width, height } = await boxOf(thumb);
        return Math.hypot(x + width / 2 - at.x, y + height / 2 - at.y);
      })
      .toBeLessThan(1.5);
    await expect(picker.getByRole("slider", { name: "Saturation" })).toHaveValue(
      dir === "ltr" ? "25" : "75",
    );
    // Past the edge it stays at the edge.
    // Inside the window: outside it Firefox says nothing of the mouse here.
    await page.mouse.move(Math.max(1, box.x - 40), Math.max(1, box.y - 40), { steps: 5 });
    await expect(code(picker)).toHaveValue(dir === "ltr" ? "#ffffff" : "#ff0000");
    await expect(page.getByLabel(`${dir} saved`)).toHaveText("");
    await page.mouse.up();
    await expect(page.getByLabel(`${dir} saved`)).toHaveText(dir === "ltr" ? "#ffffff" : "#ff0000");

    // The colour under the thumb of the hue is the one it gives.
    const hue = await boxOf(picker.locator("[data-slot=color-picker-hue]"));
    await page.mouse.click(hue.x + 10 + (hue.width - 20) / 3, hue.y + hue.height / 2);
    const slider = picker.getByRole("slider", { name: "Hue" });
    // Firefox and Safari know only whole pixels, and one of them is more than a degree.
    await expect
      .poll(async () => Math.abs(Number(await slider.inputValue()) - (dir === "ltr" ? 120 : 240)))
      .toBeLessThanOrEqual(2);
    // The key to the right goes to the right.
    const before = Number(await slider.inputValue());
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveValue(String(before + (dir === "ltr" ? 1 : -1)));
  });
}

test("Escape calls a drag off, and the next one closes the popup", everywhere, async ({ page }) => {
  await open(page);
  const field = page.getByRole("textbox", { name: "Accent" });
  await page.getByRole("button", { name: /^Accent, / }).click();
  const popup = page.getByRole("dialog", { name: "Accent" });
  const area = popup.locator("[data-slot=color-picker-area]");
  await expect(area).toBeVisible();
  await page.waitForTimeout(250);
  const box = await boxOf(area);
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 40, { steps: 3 });
  await expect(code(popup)).not.toHaveValue("#1d4ed8");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(popup).toBeVisible();
  await expect(code(popup)).toHaveValue("#1d4ed8");
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Accent, / })).toBeFocused();
  await expect(field).toHaveValue("#1d4ed8");
});

test("goes from part to part with the Tab key, the area once", async ({ page }) => {
  await open(page);
  const picker = group(page, "ltr");
  await picker.getByRole("slider", { name: "Saturation" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(picker.getByRole("slider", { name: "Brightness" })).toBeFocused();
  await page.keyboard.press("Tab");
  // Chromium has a dropper, others go straight on.
  if (await picker.getByRole("button", { name: "Pick a colour from the screen" }).count())
    await page.keyboard.press("Tab");
  await expect(picker.getByRole("slider", { name: "Hue" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(code(picker)).toBeFocused();
});

test("works in a dialog, and Escape closes the popup alone", everywhere, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Edit" }).click();
  const dialog = page.getByRole("dialog", { name: "Label", exact: true });
  await dialog.getByRole("button", { name: /^Label colour, / }).click();
  const popup = page.getByRole("dialog", { name: "Label colour" });
  await expect(popup).toBeVisible();
  await popup.getByRole("slider", { name: "Hue" }).focus();
  await page.keyboard.press("Home");
  await expect(dialog.getByRole("textbox", { name: "Label colour" })).toHaveValue(/^#d8/);
  await page.keyboard.press("Escape");
  await expect(popup).toHaveCount(0);
  await expect(dialog).toBeVisible();
});

test("on a phone the popup takes the width there is", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await page.getByRole("button", { name: /^Accent, / }).click();
  const popup = page.getByRole("dialog", { name: "Accent" });
  await expect(popup).toBeVisible();
  await page.waitForTimeout(250);
  const box = await boxOf(popup);
  expect(box.width).toBeGreaterThan(280);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
});
