import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/file-item.fixture");

test("an item is as high in each of its states", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  for (const layout of ["row", "tile", "chip"]) {
    const heights = await page
      .getByTestId(layout)
      .locator("[data-slot=file-item]")
      .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().height));
    expect(heights, layout).toHaveLength(5);
    expect(new Set(heights).size, `${layout}: ${heights}`).toBe(1);
  }
});

test("a long name keeps its ending in sight and its button in the row", async ({ page }) => {
  await open(page);
  const item = page.getByTestId("long");
  const box = await item.boundingBox();
  const button = await item.getByRole("button").boundingBox();
  if (!box || !button) throw new Error("not on the page");
  expect(box.width).toBeLessThanOrEqual(320);
  expect(button.x + button.width).toBeLessThanOrEqual(box.x + box.width);
  // What is seen of the name is drawn from these two parts.
  const drawn = item.locator("[data-tail]");
  await expect(drawn).toHaveAttribute("data-tail", /\.pdf$/);
  const name = await drawn.boundingBox();
  expect((name?.x ?? 0) + (name?.width ?? 0)).toBeLessThanOrEqual(button.x);
});

test("all of it opens the file, and removing one hands the focus on", async ({ page }) => {
  await open(page);
  const items = page.getByRole("list").getByRole("listitem");
  await items.nth(1).scrollIntoViewIfNeeded();
  const second = await items.nth(1).boundingBox();
  if (!second) throw new Error("not on the page");
  await page.mouse.click(second.x + 6, second.y + second.height - 6);
  await expect(page.locator("output")).toHaveText("two.pdf");
  await page.getByRole("button", { name: "Remove two.pdf" }).focus();
  await page.keyboard.press("Enter");
  await expect(items).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Remove three.pdf" })).toBeFocused();
});
