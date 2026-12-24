import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/searchable-select.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};

/** Its box once it has stopped growing. */
async function settled(locator: Locator) {
  await expect(locator).toBeVisible();
  await locator.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished)),
  );
  return box(locator);
}

test("stands beside a select as its twin", async ({ page }) => {
  await open(page);
  const ours = page.getByRole("combobox", { name: "Room" });
  const theirs = page.getByRole("combobox", { name: "Twin" });
  const [a, b] = [await box(ours), await box(theirs)];
  expect([a.x, a.width, a.height]).toEqual([b.x, b.width, b.height]);
  const [arrow, other] = [ours.locator("svg").last(), theirs.locator("svg").last()];
  expect(Math.abs((await box(arrow)).x - (await box(other)).x)).toBeLessThan(1);
});

test("letters typed on the closed trigger all reach the search, and the popup keeps its width", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("combobox", { name: "Room" }).focus();
  await page.keyboard.type("long");
  const search = page.getByPlaceholder("Find a room");
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("long");
  await expect(page.getByRole("option")).toHaveText(["The long room below the roof"]);
  const popup = page.getByRole("dialog");
  const { width } = await settled(popup);
  // Wider than the trigger, as the longest entry is.
  expect(width).toBeGreaterThan(205);
  await search.fill("room 1");
  await expect(page.getByRole("option").first()).toHaveText("Room 1");
  expect((await box(popup)).width).toBe(width);
});

test("opens with the chosen entry in view, and Tab and the arrow keys reach the footer", async ({
  page,
}) => {
  await open(page);
  const trigger = page.getByRole("combobox", { name: "Room" });
  await trigger.click();
  const search = page.getByPlaceholder("Find a room");
  await expect(search).toBeFocused();
  const chosen = page.getByRole("option", { name: "Room 38" });
  await expect(chosen).toBeInViewport({ ratio: 1 });
  const button = page.getByRole("button", { name: "New room" });
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(search).toBeFocused();
  await page.keyboard.type("roof");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("ArrowDown");
  await expect(button).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveText("Room 38");
});

test("above its trigger, the search stays where it is while the list gets shorter", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("combobox", { name: "Low" }).click();
  const popup = page.getByRole("dialog");
  await expect(popup).toHaveAttribute("data-side", "top");
  const before = await settled(popup);
  await page.keyboard.type("roof");
  await expect(page.getByRole("option")).toHaveCount(1);
  expect(await box(popup)).toEqual(before);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("shows the list and leaves the keyboard away", async ({ page }) => {
    await open(page);
    await page.getByRole("combobox", { name: "Room" }).tap();
    const popup = page.getByRole("dialog");
    await settled(popup);
    await expect(popup).toBeFocused();
    const search = page.getByPlaceholder("Find a room");
    await search.tap();
    await expect(search).toBeFocused();
    await expect(popup).toBeVisible();
  });
});
