import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("message-versions");

const button = (page: Page, name: string) => page.getByRole("button", { name });
const figures = (page: Page) => page.locator("[data-slot=message-versions-figures]");
const placeOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { x: Math.round(box.x), y: Math.round(box.y) };
};

for (const scene of ["Page", "Smooth", "Box"]) {
  test(`stays under the pointer while the answer above gets shorter and longer: ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    const back = button(page, "Previous version");
    await back.evaluate((row) => row.scrollIntoView({ block: "center", behavior: "instant" }));
    const before = await placeOf(back);
    // The mouse stays where it is.
    await page.mouse.move(before.x + 10, before.y + 10);
    await page.mouse.click(before.x + 10, before.y + 10);
    await expect(figures(page)).toHaveText("1 / 3");
    await page.waitForTimeout(200);
    expect(await placeOf(back)).toEqual(before);

    const on = button(page, "Next version");
    const beside = await placeOf(on);
    for (const place of ["2 / 3", "3 / 3"]) {
      await page.mouse.click(beside.x + 10, beside.y + 10);
      await expect(figures(page)).toHaveText(place);
      expect(await placeOf(on)).toEqual(beside);
    }
  });
}

test("the buttons stay where they are from 8 to 10", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Many");
  const on = button(page, "Next version");
  const before = await placeOf(on);
  for (const place of ["9 / 10", "10 / 10"]) {
    await on.click();
    await expect(figures(page)).toHaveText(place);
    expect(await placeOf(on)).toEqual(before);
  }
  // At the end the button keeps the focus, and the arrow keys go on from it.
  await expect(on).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(button(page, "Previous version")).toBeFocused();
});
