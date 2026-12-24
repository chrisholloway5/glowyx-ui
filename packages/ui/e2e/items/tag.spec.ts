import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/tag.fixture");

test("two crosses of small tags never share a place to press", async ({ page }) => {
  await open(page);
  const areas = await page
    .getByRole("group", { name: "Topics" })
    .getByRole("button")
    .evaluateAll((crosses) =>
      crosses.map((cross) => {
        const { x, y, width, height } = cross.getBoundingClientRect();
        const after = getComputedStyle(cross, "::after");
        const over = -Number.parseFloat(after.top);
        return { x: x - over, y: y - over, width: width + 2 * over, height: height + 2 * over };
      }),
    );
  expect(areas).toHaveLength(6);
  for (const [index, one] of areas.entries()) {
    expect(one.width).toBeGreaterThanOrEqual(24);
    expect(one.height).toBeGreaterThanOrEqual(24);
    for (const other of areas.slice(index + 1)) {
      const apart =
        one.x + one.width <= other.x ||
        other.x + other.width <= one.x ||
        one.y + one.height <= other.y ||
        other.y + other.height <= one.y;
      expect(apart, `${JSON.stringify(one)} and ${JSON.stringify(other)}`).toBe(true);
    }
  }
});

test("a link of two letters is wide enough to press beside its cross", async ({ page }) => {
  await open(page);
  const link = await page.getByRole("link", { name: "Io", exact: true }).boundingBox();
  expect(link?.width).toBeGreaterThanOrEqual(24);
});

test("a long word stays inside, with its cross and all of it in the title", async ({ page }) => {
  await open(page);
  const box = page.getByTestId("long");
  const edge = await box.evaluate((el) => el.getBoundingClientRect().right);
  for (const part of await box.locator("[data-slot=tag], [data-slot=tag-remove]").all()) {
    expect(await part.evaluate((el) => el.getBoundingClientRect().right)).toBeLessThanOrEqual(edge);
  }
  const words = box.locator("[data-slot=tag-label]");
  await expect(words.first()).toHaveAttribute("title", /^Donau.*beamte$/);
  await expect(words.nth(2)).not.toHaveAttribute("title");
});

test("the focus stays in the group while tags go", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const group = page.getByRole("group", { name: "Topics" });
  await group.getByRole("button", { name: "Remove Wax" }).click();
  await expect(group.getByRole("button", { name: "Remove Clay" })).toBeFocused();
  for (const _ of Array(5)) await page.keyboard.press("Delete");
  await expect(group).toBeFocused();
  await expect(group).toContainText("None");
});
