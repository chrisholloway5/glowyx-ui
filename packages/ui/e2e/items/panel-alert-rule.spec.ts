import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "panel-alert-rule", show: "block" };
const slider = (page: Page) => page.getByRole("slider", { name: "Limit" });
const field = (page: Page) => page.getByRole("textbox", { name: "Limit" });

test("the line is dragged and moved by keys, and the field follows", async ({ page }) => {
  await openPiece(page, show);
  await slider(page).scrollIntoViewIfNeeded();
  const box = await slider(page).boundingBox();
  if (!box) throw new Error("no line");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 40, { steps: 5 });
  await page.mouse.up();
  await expect(field(page)).not.toHaveValue("40");
  const dragged = Number(await field(page).inputValue());
  expect(dragged).toBeGreaterThan(40);
  await slider(page).focus();
  await page.keyboard.press("ArrowUp");
  await expect(field(page)).toHaveValue(String(dragged + 1));
});

test("Escape in a drag puts the limit back", async ({ page }) => {
  await openPiece(page, show);
  await slider(page).scrollIntoViewIfNeeded();
  const box = await slider(page).boundingBox();
  if (!box) throw new Error("no line");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 5);
  await page.mouse.down();
  // Taken beside its middle, the line doesn't jump.
  await expect(field(page)).toHaveValue("40");
  await page.mouse.move(box.x + box.width / 2, box.y - 60, { steps: 5 });
  await expect(field(page)).not.toHaveValue("40");
  await page.keyboard.press("Escape");
  await expect(field(page)).toHaveValue("40");
  await page.mouse.up();
  await expect(field(page)).toHaveValue("40");
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });
  test("a tap on the chart leaves the limit alone", async ({ page }) => {
    await openPiece(page, show);
    const chart = page.getByRole("figure");
    await chart.scrollIntoViewIfNeeded();
    const box = await chart.boundingBox();
    if (!box) throw new Error("no chart");
    await page.touchscreen.tap(box.x + box.width / 3, box.y + 20);
    await expect(field(page)).toHaveValue("40");
  });
});

test("on a narrow screen the sentence breaks into lines", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const long = "Aktiengesellschaftsversammlungsprotokoll".repeat(2);
  await openPiece(page, show, {
    props: { people: [{ id: "a", label: long }], ways: [{ id: "email", label: long }] },
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThan(1);
});
