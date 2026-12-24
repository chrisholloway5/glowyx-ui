import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/split-button.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It isn't drawn");
  return found;
};

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("the menu lines up with the end of both parts, and is as wide as them at least", async ({
  page,
}) => {
  await openPage(page);
  await page.getByRole("button", { name: "More ways to send" }).click();
  const menu = await box(page.getByRole("menu"));
  const shape = await box(page.getByRole("group", { name: "Send" }));
  expect(menu.x + menu.width).toBeCloseTo(shape.x + shape.width, 0);
  expect(menu.width).toBeCloseTo(shape.width, 0);
  expect(menu.y).toBeGreaterThan(shape.y + shape.height);
});

test("a press on the main part closes the open menu and acts once", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  await page.getByRole("button", { name: "More ways to send" }).click();
  await expect(page.getByRole("menuitem", { name: "Later" })).toBeVisible();
  await page.getByText("Send the newsletter now").click();
  await expect(page.getByRole("menu")).toBeHidden();
  await expect(page.locator("output")).toHaveText("1");
});

test("another choice changes the label and no width", async ({ page }) => {
  await openPage(page);
  const main = page.getByRole("group", { name: "Merge" }).getByRole("button").first();
  await expect(main).toHaveAccessibleName("Rebase");
  const before = await box(main);
  // An icon in a label stands as far from its words as in any button.
  const gap = await main.evaluate((element) => getComputedStyle(element).columnGap);
  await expect(main.locator("[data-slot=split-button-label]").first()).toHaveCSS("column-gap", gap);
  await page.getByRole("button", { name: "Ways to merge" }).press("ArrowDown");
  await page.getByRole("menuitemradio", { name: "Squash all changes and merge" }).click();
  await expect(main).toHaveAccessibleName("Squash all changes and merge");
  expect(await box(main)).toEqual(before);
  await expect(page.getByRole("button", { name: "Ways to merge" })).toBeFocused();
});

test("a long label wraps, and the arrow is as high as it", async ({ page }) => {
  await openPage(page);
  const [main, arrow] = [
    await box(page.getByText("Publish for everybody in the team")),
    await box(page.getByRole("button", { name: "More ways to publish" })),
  ];
  expect(main.height).toBeGreaterThan(50);
  expect(arrow.height).toBeCloseTo(main.height, 1);
  const place = await box(page.getByTestId("narrow"));
  expect(arrow.x + arrow.width).toBeLessThanOrEqual(place.x + place.width + 0.5);
});
