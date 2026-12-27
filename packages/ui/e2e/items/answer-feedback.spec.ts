import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("answer-feedback");

const form = (page: Page) => page.locator("[data-slot=answer-feedback]");
const thumb = (page: Page) => page.getByRole("button", { name: "Bad answer" });

test("two reasons are sent with the keys, the thanks keep the height and go", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Inline");
  await thumb(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("What was wrong?")).toBeFocused();
  await page.getByRole("checkbox", { name: "Not correct" }).focus();
  await page.keyboard.press("Space");
  await page.getByRole("checkbox", { name: "Too long" }).focus();
  await page.keyboard.press("Space");
  await page.getByRole("textbox").fill("Off by a year");
  // Until it has opened whole.
  await expect
    .poll(async () => {
      const first = (await form(page).boundingBox())?.height;
      await page.waitForTimeout(60);
      return first === (await form(page).boundingBox())?.height;
    })
    .toBe(true);
  const before = await page.locator("#after").boundingBox();
  await page.keyboard.press("Control+Enter");
  await expect(page.getByRole("group", { name: "Thank you, that helps." })).toBeFocused();
  await expect(page.locator("output")).toHaveText(
    '{"rating":"down","reasons":["Not correct","Too long"],"note":"Off by a year"}',
  );
  const after = await page.locator("#after").boundingBox();
  expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThan(2);
  await expect(form(page)).toHaveCount(0, { timeout: 8000 });
  await expect(thumb(page)).toBeFocused();
});

for (const name of ["Inline", "InPopover"]) {
  test(`${name}: Escape gives the focus back to the thumb`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, name);
    await thumb(page).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("What was wrong?")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(form(page)).toHaveCount(0);
    await expect(thumb(page)).toBeFocused();
    await expect(page.locator("output")).toBeEmpty();
  });
}

test("nothing hangs out of a narrow place, right to left", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Narrow");
  await thumb(page).click();
  await expect(form(page)).toBeVisible();
  const outer = await form(page).boundingBox();
  for (const part of await form(page).locator("button, [role=checkbox], textarea").all()) {
    const inner = await part.boundingBox();
    if (!inner || !outer) throw new Error("not there");
    expect(inner.x).toBeGreaterThanOrEqual(outer.x - 0.5);
    expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
  }
});
